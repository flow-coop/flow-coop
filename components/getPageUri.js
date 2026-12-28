const PUBLISHED_ORIGIN = "https://flowcoop.eu";

export function getPageUri(pageBaseURI) {
  return new URL(pageBaseURI);
}

export function isLoopback(pageUri) {
  return pageUri.hostname === "localhost" || pageUri.hostname === "127.0.0.1";
}

export function getVersionContextUri(element) {
  const pageUri = getPageUri(element.baseURI);
  if (isLoopback(pageUri) && element.closest("flow-page[published-history]")) {
    return new URL(`${pageUri.pathname}${pageUri.search}${pageUri.hash}`, PUBLISHED_ORIGIN);
  }
  return pageUri;
}
