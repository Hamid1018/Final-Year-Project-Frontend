export function getCookie(name) {
  if (typeof document === "undefined" || !document.cookie) return null;
  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [rawKey, ...rawVal] = cookie.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rawVal.join("="));
    }
  }
  return null;
}

export function getCsrfHeaders(method = "GET", extraHeaders = {}) {
  const headers = { ...extraHeaders };
  const upperMethod = method.toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(upperMethod)) {
    const token = getCookie("csrftoken");
    if (token && !headers["X-CSRFToken"]) {
      headers["X-CSRFToken"] = token;
    }
  }
  return headers;
}
