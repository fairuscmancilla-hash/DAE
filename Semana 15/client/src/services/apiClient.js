import axios from "axios";

import { clearAuth, readAuth, writeAuth } from "../lib/authStorage.js";

// The API address lives here and nowhere else in the storefront codebase.
const baseURL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8003";

export const apiClient = axios.create({
  baseURL: `${baseURL}/api/`,
});

let refreshPromise = null;

async function refreshAccessToken() {
  if (!refreshPromise) {
    const { refresh, user } = readAuth();
    if (!refresh || !user) throw new Error("No refresh token available");

    refreshPromise = axios
      .post(`${baseURL}/api/auth/token/refresh/`, { refresh })
      .then(({ data }) => {
        const next = { access: data.access, refresh: data.refresh || refresh, user };
        writeAuth(next);
        return next.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function shouldSkipRefresh(url) {
  return ["auth/login/", "auth/token/", "auth/token/refresh/"].some((path) =>
    String(url || "").includes(path),
  );
}

// The token is read on every request, so login and logout take effect at once.
apiClient.interceptors.request.use((config) => {
  const { access } = readAuth();
  if (access) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

// On 401, try refreshing once; if refresh fails, close the session.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const original = error?.config || {};
    const url = String(original.url || "");

    if (status === 401 && !original._retry && !shouldSkipRefresh(url)) {
      original._retry = true;
      try {
        const access = await refreshAccessToken();
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${access}`;
        return apiClient(original);
      } catch {
        clearAuth();
        window.dispatchEvent(new Event("dae15:unauthorized"));
        return Promise.reject(error);
      }
    }

    if (status === 401 && !shouldSkipRefresh(url)) {
      clearAuth();
      window.dispatchEvent(new Event("dae15:unauthorized"));
    }

    return Promise.reject(error);
  },
);

function flatMessages(value) {
  if (Array.isArray(value)) return value.map(flatMessages).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(flatMessages).join(" ");
  return String(value);
}

export function describeApiError(error) {
  if (!error?.response) {
    if (error?.code === "ERR_NETWORK" || error?.message === "Network Error") {
      return "No se pudo conectar con la API. Revisa que Django esté encendido y que el origen esté autorizado.";
    }
    return error?.message || "Error inesperado de red.";
  }
  const { status, data } = error.response;
  if (status === 400) {
    const details = Object.entries(data || {})
      .map(([field, messages]) => `${field}: ${flatMessages(messages)}`)
      .join(" · ");
    return `La API rechazó los datos. ${details || "Revisa el formulario."}`;
  }
  if (status === 401) return "La sesión no es válida o expiró. Ingresa de nuevo.";
  if (status === 403) return "No tienes permiso para esta operación.";
  if (status === 404) return "El recurso solicitado no existe.";
  if (status === 409) {
    const detail = data?.detail ?? data;
    return `No hay stock suficiente para completar el pedido. ${flatMessages(detail)}`.trim();
  }
  return `Error del servidor (${status}). Inténtalo de nuevo.`;
}

function bodyConfig(payload) {
  if (typeof FormData !== "undefined" && payload instanceof FormData) return {};
  return { headers: { "Content-Type": "application/json" } };
}

export async function listResource(path, params) {
  const { data } = await apiClient.get(path, { params });
  return data;
}

export async function getResource(path, id) {
  const { data } = await apiClient.get(`${path}${id}/`);
  return data;
}

export async function createResource(path, payload) {
  const { data } = await apiClient.post(`${path}`, payload, bodyConfig(payload));
  return data;
}

export async function updateResource(path, id, payload) {
  const { data } = await apiClient.put(`${path}${id}/`, payload, bodyConfig(payload));
  return data;
}

export async function deleteResource(path, id) {
  await apiClient.delete(`${path}${id}/`);
}
