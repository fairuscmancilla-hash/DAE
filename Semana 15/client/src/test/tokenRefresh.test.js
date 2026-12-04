import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AUTH_STORAGE_KEY, readAuth } from "../lib/authStorage.js";
import { apiClient } from "../services/apiClient.js";

const SESSION = { access: "old-access", refresh: "refresh-1", user: { username: "cliente1" } };

// A fake transport for apiClient: answers 401 to the expired token and 200 to the new one.
function fakeServer() {
  const seen = [];
  apiClient.defaults.adapter = async (config) => {
    seen.push(config.headers.Authorization);
    if (config.headers.Authorization === "Bearer new-access") {
      return { data: { ok: true }, status: 200, statusText: "OK", headers: {}, config };
    }
    const error = new Error("Unauthorized");
    error.config = config;
    error.response = { status: 401, data: { detail: "Token expired" }, config };
    throw error;
  };
  return seen;
}

describe("token expiry handled in the Axios interceptor", () => {
  let originalAdapter;

  beforeEach(() => {
    originalAdapter = apiClient.defaults.adapter;
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(SESSION));
  });

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("on 401 refreshes once, stores the new access token and retries the request", async () => {
    const seen = fakeServer();
    const refresh = vi.spyOn(axios, "post").mockResolvedValue({ data: { access: "new-access" } });

    const response = await apiClient.get("orders/");

    expect(response.status).toBe(200);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh.mock.calls[0][0]).toMatch(/\/api\/auth\/token\/refresh\/$/);
    expect(refresh.mock.calls[0][1]).toEqual({ refresh: "refresh-1" });
    expect(seen).toEqual(["Bearer old-access", "Bearer new-access"]);
    expect(readAuth().access).toBe("new-access");
  });

  it("if the refresh token is no longer valid, closes the session and asks for login", async () => {
    fakeServer();
    vi.spyOn(axios, "post").mockRejectedValue(Object.assign(new Error("401"), { response: { status: 401 } }));
    const onUnauthorized = vi.fn();
    window.addEventListener("dae15:unauthorized", onUnauthorized);

    await expect(apiClient.get("orders/")).rejects.toMatchObject({ response: { status: 401 } });

    expect(readAuth().access).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    window.removeEventListener("dae15:unauthorized", onUnauthorized);
  });
});
