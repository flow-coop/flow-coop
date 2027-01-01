import { ReceiveResourceOS } from "./ReceiveResourceOS.js";
import { getPageUri, isLoopback } from "./getPageUri.js";
import { LDP_CONTAINS, loadLocalDirectory } from "./loadLocalDirectory.js";

class RelativePOSResource extends ReceiveResourceOS {
  connectedCallback() {
    if (!this.initialized) this.initialize();
    if (this.localDirectory && !this.loadingDirectory) super.connectedCallback();
  }

  initialize() {
    this.initialized = true;

    const uri = this.getAttribute("uri");

    if (!uri) {
      throw new Error("<relative-pos-resource> requires a uri");
    }

    const pageUri = getPageUri(this.baseURI);
    this.resourceUri = new URL(uri, pageUri);

    this.localDirectory =
      isLoopback(pageUri) &&
      this.resourceUri.origin === pageUri.origin &&
      this.resourceUri.pathname.endsWith("/") &&
      this.querySelector(`:scope > pos-list[rel="${LDP_CONTAINS}"]`) !== null;

    this.content = document.createDocumentFragment();
    this.content.append(...this.childNodes);
    if (!this.localDirectory) this.renderResource();
  }

  disconnectedCallback() {
    clearTimeout(this._osTimer);
  }

  update() {
    if (!this.os || this.loadingDirectory) return false;
    this.loadingDirectory = true;
    void this.renderDirectory();
    return true;
  }

  async renderDirectory() {
    const optional = this.hasAttribute("optional-directory");
    const loaded = await loadLocalDirectory(this.os, this.resourceUri, optional)
      .catch(() => false);
    this.renderResource(loaded);
  }

  renderResource(lazy = false) {
    const resource = document.createElement("pos-resource");
    resource.setAttribute("uri", this.resourceUri.href);
    if (lazy) resource.setAttribute("lazy", "");

    resource.append(this.content);
    this.replaceChildren(resource);
  }
}

customElements.define("relative-pos-resource", RelativePOSResource);
