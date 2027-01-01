export function getPageUri(pageBaseURI) {
  return new URL(pageBaseURI);
}

export function isLoopback(pageUri) {
  return pageUri.hostname === "localhost" || pageUri.hostname === "127.0.0.1";
}
