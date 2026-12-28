import { getPageUri, getVersionContextUri, isLoopback } from "./getPageUri.js";

class RelativePOSResource extends HTMLElement {
  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    
    const uri = this.getAttribute("uri");

    if (!uri) {
      throw new Error("<relative-pos-resource> requires a uri");
    }

    const pageUri = this.hasAttribute("version-context")
      ? getVersionContextUri(this)
      : getPageUri(this.baseURI);
    const localUri = isLoopback(pageUri) ? this.getAttribute("local-uri") : null;
    const resource = document.createElement("pos-resource");
    resource.setAttribute("uri", new URL(localUri || uri, pageUri).href);

    resource.append(...this.childNodes);
    this.replaceChildren(resource);
  }
}

customElements.define("relative-pos-resource", RelativePOSResource);