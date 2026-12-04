import { apiClient } from "./apiClient.js";

export const authService = {
  async login(username, password) {
    const { data } = await apiClient.post("auth/login/", { username, password });
    return data;
  },

  async logout() {
    await apiClient.post("auth/logout/");
  },

  async me() {
    const { data } = await apiClient.get("auth/me/");
    return data;
  },
};
