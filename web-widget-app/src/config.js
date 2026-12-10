const trimSlash = (value) => String(value || "").replace(/\/+$/, "");

// Same base URL your React app uses (VITE_API_BASE_URL).
export const API_BASE_URL = trimSlash(import.meta.env.VITE_API_BASE_URL);

export const SHOW_WIDGET_PREVIEW =
  Boolean(import.meta.env.VITE_SHOW_WIDGET_PREVIEW);
  
// ngrok's free tier answers browser fetches with a warning page (HTTP 200, no
// CORS headers) unless the request carries this header. Only attach it for
// ngrok hosts so production calls stay simple GETs.
export function apiHeaders(extra = {}) {
  const headers = { Accept: "application/json", ...extra };
  try {
    if (new URL(API_BASE_URL).hostname.includes("ngrok")) {
      headers["ngrok-skip-browser-warning"] = "true";
    }
  } catch {
    // API_BASE_URL is empty or relative.
  }
  return headers;
}

// Same `/google_review/` prefix as src/constants/api_endpoints.js in the React app.
export const ENDPOINTS = {
  getWebWidgetData: `${API_BASE_URL}/google-review/web-widget/data/`,
};

export const GET_WEB_WIDGET_DATA = ENDPOINTS.getWebWidgetData;
