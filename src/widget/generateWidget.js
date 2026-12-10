import { createHtml } from "./createHtml.js";
import { createCss } from "./createCss.js";
import { createJs } from "./createJs.js";
import { ENDPOINTS } from "../config.js";

function createElementId() {
  return `ghl-rw-${Math.random().toString(36).slice(2, 10)}`;
}

// Returns the same { html, js, elementStore } payload your previous widget
// sent to HighLevel.
//
// elementStore is what HighLevel saves and hands back on reload. It keeps the
// location, selected layout, setting ID, and element ID, but never draft settings.
// Published widgets fetch reviews and settings on each page view. A temporary
// preview_payload can render builder drafts without a loading state or refetch.
export function generateWidget({
  location_id,
  widget_setting_id,
  display_type,
  element_id,
  get_web_widget_data_url = ENDPOINTS.getWebWidgetData,
  preview_payload,
  preview_payload_expires_at,
  // Cache-bust each emitted version without changing the server cache key.
  version,
  // Draft settings stay in the generated JS, not HighLevel's elementStore.
  draft_settings,
  draft_expires_at,
}) {
  const elementId = element_id || createElementId();
  const elementStore = {
    location_id,
    widget_setting_id,
    display_type,
    element_id: elementId,
  };

  const config = {
    element_id: elementId,
    location_id,
    widget_setting_id,
    display_type,
    get_web_widget_data_url: version
      ? `${get_web_widget_data_url}${get_web_widget_data_url.includes("?") ? "&" : "?"}v=${version}`
      : get_web_widget_data_url,
    ...(preview_payload ? { preview_payload } : {}),
    ...(preview_payload_expires_at ? { preview_payload_expires_at } : {}),
    ...(draft_settings ? { draft_settings, draft_expires_at } : {}),
  };

  return {
    html: `<style>\n${createCss()}\n</style>\n${createHtml(elementId)}`,
    js: createJs(config),
    elementStore,
  };
}
