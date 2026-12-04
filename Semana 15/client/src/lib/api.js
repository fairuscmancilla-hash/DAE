import { apiClient } from "../services/apiClient.js";

// The quiz screens (labs 11-13) share the store's API client: one base address, and the JWT of the
// person who logged in, added by the interceptor. No token is read from a VITE_ variable: those are
// bundled into the JavaScript that every browser downloads.
export const api = apiClient;

function flatMessages(value) {
  if (Array.isArray(value)) return value.map(flatMessages).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(flatMessages).join(" ");
  return String(value);
}

export function describeApiError(error) {
  if (!error?.response) {
    if (error?.code === "ERR_NETWORK" || error?.message === "Network Error") {
      return "No se pudo conectar con la API. Revisa que Django esté encendido y que el origen esté autorizado (CORS).";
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
  if (status === 401 || status === 403) return "No tienes permiso para esta operación (token ausente, inválido o sin permisos).";
  if (status === 404) return "El recurso solicitado no existe.";
  return `Error del servidor (${status}). Inténtalo de nuevo.`;
}

export async function fetchExams() {
  const { data } = await api.get("exams/");
  return data.results;
}

export async function fetchQuestions() {
  const { data } = await api.get("questions/");
  return { items: data.results, count: data.count };
}

export async function createQuestion(payload) {
  const { data } = await api.post("questions/", payload);
  return data;
}

export async function deleteQuestion(id) {
  await api.delete(`questions/${id}/`);
}
