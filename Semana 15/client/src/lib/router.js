export const DEFAULT_ROUTE = "catalog";

const SIMPLE_ROUTES = new Set([
  "catalog",
  "cart",
  "login",
  "orders",
  "home",
  "questions",
  "new",
  "product-new",
]);

function asPositiveId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function parseRoute(hash) {
  const raw = String(hash || "").replace(/^#/, "").trim();
  if (!raw) return { name: DEFAULT_ROUTE, params: {} };

  const [pathPart, queryPart = ""] = raw.split("?");
  const path = pathPart.replace(/^\/+|\/+$/g, "");
  const [head, second] = path.split("/");
  const query = Object.fromEntries(new URLSearchParams(queryPart));

  if (head === "product" || head === "product-edit") {
    const id = asPositiveId(second);
    if (id) return { name: head, params: { id } };
  }

  if (head === "product-new") return { name: "product-new", params: query };
  if (SIMPLE_ROUTES.has(head)) return { name: head, params: query };

  // Compatibility with the hash names used by Lab 13.
  if (path.startsWith("product-edit-")) {
    const id = asPositiveId(path.slice("product-edit-".length));
    if (id) return { name: "product-edit", params: { id } };
  }
  if (path.startsWith("product-detail-")) {
    const id = asPositiveId(path.slice("product-detail-".length));
    if (id) return { name: "product", params: { id } };
  }

  return { name: DEFAULT_ROUTE, params: {} };
}

export function buildHash(name, params = {}) {
  if (name === "product" || name === "product-edit") {
    const id = asPositiveId(params.id);
    return id ? `#/${name}/${id}` : `#/${DEFAULT_ROUTE}`;
  }

  const base = SIMPLE_ROUTES.has(name) ? name : DEFAULT_ROUTE;
  const query = new URLSearchParams();
  if (base === "login" && params.next) query.set("next", params.next);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return `#/${base}${suffix}`;
}
