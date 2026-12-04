import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/apiClient.js", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import { apiClient } from "../services/apiClient.js";
import { authService } from "../services/authService.js";
import { orderService } from "../services/orderService.js";

beforeEach(() => vi.clearAllMocks());

describe("store services", () => {
  it("logs in through the auth endpoint", async () => {
    apiClient.post.mockResolvedValue({
      data: { access: "acc", refresh: "ref", user: { id: 1, username: "cliente1" } },
    });

    await expect(authService.login("cliente1", "clave")).resolves.toEqual({
      access: "acc",
      refresh: "ref",
      user: { id: 1, username: "cliente1" },
    });
    expect(apiClient.post).toHaveBeenCalledWith("auth/login/", {
      username: "cliente1",
      password: "clave",
    });
  });

  it("sends only product ids and quantities when confirming an order", async () => {
    apiClient.post.mockResolvedValue({ data: { id: 7, total: "25.00" } });

    const order = await orderService.create([
      { id: 1, name: "Café", price: "99.99", quantity: 2 },
      { id: 2, name: "Té", price: "1.00", quantity: 1 },
    ]);

    expect(order.id).toBe(7);
    expect(apiClient.post).toHaveBeenCalledWith("orders/", {
      lines: [
        { product_id: 1, quantity: 2 },
        { product_id: 2, quantity: 1 },
      ],
    });
  });

  it("lists the caller's orders", async () => {
    apiClient.get.mockResolvedValue({ data: { count: 0, results: [] } });
    await expect(orderService.list()).resolves.toEqual({ count: 0, results: [] });
    expect(apiClient.get).toHaveBeenCalledWith("orders/");
  });
});
