export const LDP_CONTAINS = "http://www.w3.org/ns/ldp#contains";

export async function loadLocalDirectory(os, directory, optional = false) {
  const response = await fetch(directory, { redirect: "error" });
  if (optional && response.status === 404) return true;
  if (!response.ok || !response.headers.get("content-type")?.startsWith("text/html")) {
    return false;
  }

  // Python's static server exposes child directories as HTML links.
  const listing = new DOMParser().parseFromString(await response.text(), "text/html");
  if (!listing.title.startsWith("Directory listing for ")) return false;

  const children = [...listing.querySelectorAll("body > ul > li > a[href]")]
    .map(link => new URL(link.getAttribute("href"), directory))
    .filter(child => {
      if (child.origin !== directory.origin || child.search || child.hash) return false;
      if (!child.pathname.startsWith(directory.pathname) || !child.pathname.endsWith("/")) return false;
      const name = child.pathname.slice(directory.pathname.length, -1);
      return name && !name.startsWith(".") && !name.includes("/");
    });

  // Provide the usual containment relation to PodOS's local store.
  os.store.loadModule({
    default: class {
      constructor({ store }) {
        const container = store.sym(directory.href);
        const contains = store.sym(LDP_CONTAINS);
        for (const child of children) {
          store.add(container, contains, store.sym(child.href), container);
        }
      }
    }
  });
  return true;
}
