export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function parseJsonResponse(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `Respons server tidak valid (${res.status}).` };
  }
}
