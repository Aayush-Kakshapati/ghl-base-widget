import { API_BASE_URL, apiHeaders } from "../config.js";

/*
 * Widget saves target the existing setting ID. The React app keeps its
 * create-or-update behavior by omitting the update_only flag.
 * Override with VITE_WIDGET_SETTINGS_URL if your API is mounted at a different URL.
 */
const WIDGET_SETTINGS_URL =
  import.meta.env.VITE_WIDGET_SETTINGS_URL ||
  `${API_BASE_URL}/google-review/widget-settings/`;

export const widgetSettingsUrl = () => WIDGET_SETTINGS_URL;

export class SettingsSaveError extends Error {}

// DRF validation errors look like { field: ["message"] } (or { detail: "..." }).
function describe(status, data) {
  if (data && typeof data === "object") {
    if (typeof data.detail === "string") return data.detail;
    const [field, messages] = Object.entries(data)[0] || [];
    if (field) {
      const text = Array.isArray(messages) ? messages[0] : messages;
      return `${field.replace(/_/g, " ")}: ${text}`;
    }
  }
  return status >= 500
    ? "The server returned an error. Your change was not saved."
    : "Could not save this change.";
}

// PATCH changed fields -> the full saved widget settings. Throws SettingsSaveError.
export async function updateWidgetSettings(location_id, display_type, fields, widget_setting_id) {
  let res;
  try {
    res = await fetch(widgetSettingsUrl(), {
      method: "PATCH",
      headers: apiHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ ...fields, location_id, display_type, widget_setting_id, update_only:true}),
    });
  } catch {
    throw new SettingsSaveError(
      "Could not reach the server. Your change was not saved.",
    );
  }

  const data = await res.json().catch(() => null); // a 500 page is HTML, not JSON
  if (res.ok && data) return data.widget_settings || data;
  if (typeof data?.error === "string") {
    throw new SettingsSaveError(data.error);
  }
  throw new SettingsSaveError(describe(res.status, data));
}
