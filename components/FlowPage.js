import { getPageUri } from "./getPageUri.js";

const flowPageTemplatePromise = fetch("/templates/pages/flow-page.html")
  .then(response => {
    if (!response.ok) {
      throw new Error(
        `Failed to load Flow page template: ${response.status}`
      );
    }

    return response.text();
  });

class FlowPage extends HTMLElement {
  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    /*
     * Move the page-specific content out of <flow-page> while
     * the shared page structure is assembled.
     *
     * This avoids cloning, serializing or re-parsing the page content.
     */
    const pageContent = document.createDocumentFragment();
    pageContent.append(...this.childNodes);

    // PodOS matches list predicates by their absolute IRI.
    for (const list of pageContent.querySelectorAll("pos-list[data-page-rel]")) {
      const predicate = new URL(list.dataset.pageRel, getPageUri(this.baseURI));
      list.setAttribute("rel", predicate.href);
    }

    const html = await flowPageTemplatePromise;
    const template = document.createElement("template");
    template.innerHTML = html;

    const omitted = this.getAttribute("omit")?.split(/\s+/) ?? [];
    for (const part of template.content.querySelectorAll("[data-flow-part]")) {
      if (omitted.includes(part.dataset.flowPart)) part.remove();
    }

    const content = template.content.querySelector("[data-flow-content]");

    if (!content) {
      throw new Error(
        "Flow page template must contain <div data-flow-content></div>"
      );
    }

    content.replaceWith(pageContent);
    this.replaceChildren(template.content);
  }
}

if (!customElements.get("flow-page")) {
  customElements.define("flow-page", FlowPage);
}
