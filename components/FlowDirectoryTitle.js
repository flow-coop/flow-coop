import { ReceiveResourceOS } from "./ReceiveResourceOS.js";

const SCHEMA_NAME = "https://schema.org/name";

class FlowDirectoryTitle extends ReceiveResourceOS {
  disconnectedCallback() {
    clearTimeout(this._osTimer);
    this.folderUri = undefined;
  }

  update() {
    const resource = this.resource;
    if (!this.os || !resource) return false;
    if (this.folderUri === resource.uri) return true;

    this.folderUri = resource.uri;
    this.textContent = resource.label();

    const folder = new URL(resource.uri);
    if (
      folder.origin === window.location.origin &&
      folder.pathname.endsWith("/") &&
      new URL("..", folder).pathname !== "/"
    ) {
      void this.loadTitle(folder);
    }
    return true;
  }

  async loadTitle(folder) {
    const record = new URL("index.ttl#it", folder).href;
    const { store } = this.os;
    try {
      await store.fetch(record);
      const title = store.get(record).anyValue(SCHEMA_NAME);
      if (title && this.folderUri === folder.href) this.textContent = title;
    } catch {
      // The folder link remains usable when its page record is unavailable.
    }
  }
}

customElements.define("flow-directory-title", FlowDirectoryTitle);
