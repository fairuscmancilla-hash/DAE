import { describe, expect, it } from "vitest";

import { buildHash, parseRoute } from "../lib/router.js";

describe("hash router", () => {
  it("opens the catalog by default", () => {
    expect(parseRoute("")).toEqual({ name: "catalog", params: {} });
    expect(parseRoute("#/catalog")).toEqual({ name: "catalog", params: {} });
  });

  it("reads product detail routes with a numeric id", () => {
    expect(parseRoute("#/product/12")).toEqual({
      name: "product",
      params: { id: 12 },
    });
    expect(buildHash("product", { id: 12 })).toBe("#/product/12");
  });

  it("keeps the post-login destination in the query string", () => {
    expect(parseRoute("#/login?next=cart")).toEqual({
      name: "login",
      params: { next: "cart" },
    });
    expect(buildHash("login", { next: "orders" })).toBe("#/login?next=orders");
  });

  it("accepts the Lab 13 hash names and rejects invalid ids", () => {
    expect(parseRoute("#product-edit-4")).toEqual({
      name: "product-edit",
      params: { id: 4 },
    });
    expect(parseRoute("#product-detail-4")).toEqual({
      name: "product",
      params: { id: 4 },
    });
    expect(parseRoute("#/product/abc")).toEqual({ name: "catalog", params: {} });
  });
});
