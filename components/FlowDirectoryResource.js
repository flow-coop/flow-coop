import { ReceiveResourceOS } from "./ReceiveResourceOS.js";
import { getPageUri } from "./getPageUri.js";

// Check the RDF subject itself so descriptions and other metadata can stand alone.
const subjectLookup = {
  default: class {
    constructor({ store }) {
      this.has = (uri, documentUri) =>
        store.holds(store.sym(uri), null, null, store.sym(documentUri));
    }
  },
};

const pendingPageRequests = new WeakMap();

function fetchPageRecord(store, documentUri) {
  let requests = pendingPageRequests.get(store);
  if (!requests) {
    requests = new Map();
    pendingPageRequests.set(store, requests);
  }
  let request = requests.get(documentUri);
  if (!request) {
    request = store.fetch(documentUri).finally(() => {
      requests.delete(documentUri);
    });
    requests.set(documentUri, request);
  }
  return request;
}

class FlowDirectoryResource extends ReceiveResourceOS {
  constructor() {
    super();
    this.view = document.createElement("pos-resource");
    this.view.setAttribute("lazy", "");
    this.view.hidden = true;
    this.view.append(document.createElement("slot"));
    this.attachShadow({ mode: "open" }).append(this.view);
  }

  disconnectedCallback() {
    clearTimeout(this._osTimer);
    this.sourceUri = undefined;
    this.store = undefined;
  }

  update() {
    if (!this.isConnected || !this.os || !this.resource) return false;
    if (this.sourceUri === this.resource.uri && this.store === this.os.store) return true;

    this.sourceUri = this.resource.uri;
    this.store = this.os.store;
    const folder = new URL(this.sourceUri);
    const page = getPageUri(this.baseURI);
    if (
      folder.origin === page.origin &&
      !folder.search &&
      !folder.hash &&
      folder.pathname.endsWith("/") &&
      new URL("..", folder).pathname !== "/"
    ) {
      // Pick the initial context before PodOS children subscribe to it.
      void this.loadPageRecord(folder);
    } else {
      this.showResource(this.sourceUri);
    }
    return true;
  }

  showResource(uri) {
    this.view.setAttribute("uri", uri);
    this.view.hidden = false;
  }

  async loadPageRecord(folder) {
    const { sourceUri, store } = this;
    const documentUri = new URL("index.ttl", folder).href;
    const record = documentUri + "#it";
    let uri = sourceUri;
    try {
      await fetchPageRecord(store, documentUri);
      if (store.loadModule(subjectLookup).has(record, documentUri)) uri = record;
    } catch {
      // A folder without an available page record still has its original resource.
    }
    if (this.sourceUri === sourceUri && this.store === store) {
      this.showResource(uri);
    }
  }
}

customElements.define("flow-directory-resource", FlowDirectoryResource);
