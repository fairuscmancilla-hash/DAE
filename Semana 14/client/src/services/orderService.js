import { apiClient } from "./apiClient.js";

export const orderService = {
  async list() {
    const { data } = await apiClient.get("orders/");
    return data;
  },

  async create(items) {
    const lines = items.map((item) => ({
      product_id: item.id,
      quantity: item.quantity,
    }));
    const { data } = await apiClient.post("orders/", { lines });
    return data;
  },

  async get(id) {
    const { data } = await apiClient.get(`orders/${id}/`);
    return data;
  },
};
