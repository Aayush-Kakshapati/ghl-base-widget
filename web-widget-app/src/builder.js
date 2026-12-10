/*********************
 *
 * the commented widget settings id is for multiple widgets for later updates
 *
 * *******************/

import * as realGhl from "./ghl.js";
import { generateWidget } from "./widget/generateWidget.js";
import { InstallationError, verifyInstallation } from "./installation.js";
import { API_BASE_URL, GET_WEB_WIDGET_DATA } from "./config.js";
import { h } from "./settings/dom.js";
import { createSettingsPanel } from "./settings/panel.js";
import { createDropdown } from "./settings/dropdown.js";
import { updateWidgetSettings } from "./settings/api.js";
import { SHOW_WIDGET_PREVIEW } from "./config.js";

/* ---------- tiny DOM helpers (builder UI only; the widget itself uses jQuery) ---------- */

function field(id, label, placeholder) {
  const wrap = h("div", "field");
  const labelEl = h("label", "", label);
  labelEl.htmlFor = id;
  const input = h("input");
  Object.assign(input, {
    id,
    name: id,
    type: "text",
    placeholder,
    autocomplete: "off",
    spellcheck: false,
  });
  wrap.append(labelEl, input);
  return { wrap, input };
}

/*
 * The builder is a small form. The user opens "Installation" in the React app,
 * copies the Location ID and the Widget ID, and pastes them here. We check them
 * against the data endpoint and only then send the widget to HighLevel, so a
 * typo never replaces a working widget.
 *
 * `ghl` is injectable so tests can run without HighLevel.
 */
export async function startBuilder(app, { ghl = realGhl } = {}) {
  if (!API_BASE_URL) {
    app.replaceChildren(
      h(
        "p",
        "status is-error",
        "VITE_API_BASE_URL is not set. Copy .env.example to .env and set it.",
      ),
    );
    return;
  }

  const saved = await ghl.getElementStore(); // ids saved by HighLevel from an earlier session
  let elementId = saved?.element_id;
  let applied = false;
  let latestPreviewPayload = null;
  let previewTimer = null;
  const GHL_DRAFT_DELAY_MS = 400;
  const GHL_DRAFT_TTL_MS = 30 * 60 * 1000;
  let ghlDraftTimer = null;
  let ghlHasDraft = false;
  let confirmedSettings = null;
  let activeIds = null;
  let switchingConfiguration = false;

  function emitToGHL(
    { location_id, display_type, widget_setting_id },
    previewPayload = null,
  ) {
    const previewPayloadExpiresAt = previewPayload
      ? Date.now() + GHL_DRAFT_TTL_MS
      : undefined;
    const widget = generateWidget({
      location_id,
      display_type,
      widget_setting_id,
      element_id: elementId,
      version: Date.now(),
      ...(previewPayload
        ? {
            preview_payload: previewPayload,
            preview_payload_expires_at: previewPayloadExpiresAt,
          }
        : {}),
    });
    elementId = widget.elementStore.element_id;
    ghl.sendToGHL(widget);
    ghlHasDraft = Boolean(previewPayload);
  }

  function sameSettings(a, b) {
    const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
    return [...keys].every((key) => Object.is(a?.[key], b?.[key]));
  }

  function scheduleGHLDraft(payload) {
    clearTimeout(ghlDraftTimer);
    ghlDraftTimer = setTimeout(() => {
      if (!activeIds) return;
      if (sameSettings(payload.widget_settings, confirmedSettings)) {
        if (ghlHasDraft) emitToGHL(activeIds);
        return;
      }
      emitToGHL(activeIds, payload);
    }, GHL_DRAFT_DELAY_MS);
  }

  function resetGHL() {
    clearTimeout(ghlDraftTimer);
    if (activeIds && ghlHasDraft) emitToGHL(activeIds);
  }

  window.addEventListener("pagehide", resetGHL);

  function sendPreviewUpdate(payload = latestPreviewPayload) {
    if (!payload) return;
    const iframe = previewBox.querySelector("iframe.preview");
    iframe?.contentWindow?.postMessage(
      { type: "ghl-rw-preview-update", payload },
      window.location.origin,
    );
  }

  // Form
  const location = field(
    "location_id",
    "Location ID",
    "Paste from the Installation page",
  );
  // const setting = field(
  //   "widget_setting_id",
  //   "Widget ID",
  //   "Paste from the Installation page",
  // );
  location.input.value = saved?.location_id || "";
  // setting.input.value = saved?.widget_setting_id || "";

  const searchButton = h("button", "", "Search");
  searchButton.type = "submit";
  const status = h("p", "status");
  status.setAttribute("role", "status");
  status.hidden = true;
  const settingsBox = h("div", "settings-box");
  const previewBox = h("div", "preview-box");

  // Dropdown
  const displayType = h("div", "field");
  displayType.hidden = true;
  const displayTypeLabel = h("label", "", "Display Type");
  displayTypeLabel.htmlFor = "display_type";

  const displayTypeSelect = createDropdown({
    id: "display_type",
    label: "Display Type",
    className: "display-select",
    disabled: true,
  });

  const applyButton = h("button", "apply-btn", "Apply");
  applyButton.type = "button";
  applyButton.hidden = true;

  displayType.append(displayTypeLabel, displayTypeSelect.el, applyButton);

  const form = h("form", "form");
  form.noValidate = true;
  // form.append(location.wrap, setting.wrap, button);
  form.append(location.wrap, displayType, searchButton);

  const setupBox = h("div", "setup-box");
  setupBox.append(
    h(
      "p",
      "hint",
      // 'In the app, open "Installation" and copy your Location ID and Widget ID into the fields below.',
      'In the app, open "Installation" and copy your Location ID into the field below.',
    ),
    form,
  );

  // Message and Unlink btn
  const connectedBox = h("div", "connected-box");
  connectedBox.hidden = true;
  connectedBox.append(
    h(
      "p",
      "connected-message",
      "Connected. The preview is what will appear on your page. Unlink to connect to a different location.",
    ),
  );
  const unlinkButton = h("button", "unlink-btn", "Unlink");
  unlinkButton.type = "button";
  const changeWidgetButton = h("button", "change-widget-btn", "Change Widget");
  changeWidgetButton.type = "button";
  const connectedActions = h("div", "connected-actions");
  connectedActions.append(changeWidgetButton, unlinkButton);
  connectedBox.append(connectedActions);

  const workspace = h(
    "div",
    `workspace${SHOW_WIDGET_PREVIEW ? " has-preview" : ""}`,
  );
  workspace.append(settingsBox, ...(SHOW_WIDGET_PREVIEW ? [previewBox] : []));

  app.replaceChildren(
    h("h1", "", "Google Reviews Widget"),
    setupBox,
    connectedBox,
    status,
    workspace,
  );

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = `status ${kind || ""}`.trim();
    status.hidden = !text;
  }

  function setConnected(connected) {
    setupBox.hidden = connected;
    connectedBox.hidden = !connected;
  }

  function showPreview(
    location_id,
    display_type,
    widget_setting_id,
    elementId,
    previewPayload = latestPreviewPayload,
  ) {
    if (!SHOW_WIDGET_PREVIEW) return;

    const initialPreviewPayload = previewPayload || latestPreviewPayload;
    latestPreviewPayload = initialPreviewPayload;

    const previewWidget = generateWidget({
      location_id,
      display_type,
      widget_setting_id,
      element_id: elementId,
      get_web_widget_data_url: `${GET_WEB_WIDGET_DATA}?nocache=${Date.now()}`,
      preview_payload: initialPreviewPayload || undefined,
    });

    const iframe = h("iframe", "preview");
    iframe.title = "Widget preview";
    iframe.srcdoc =
      `<!DOCTYPE html><html><head><meta charset="UTF-8">` +
      `<style>` +
      `html,body{width:100%;height:100%;margin:0}` +
      `body{font-family:sans-serif}` +
      `.ghl-rw-root{box-sizing:border-box;width:100%;height:100%;min-height:100%;background:var(#fff)}` +
      `</style></head>` +
      `<body>${previewWidget.html}<script>${previewWidget.js}<\/script></body></html>`;
    iframe.addEventListener("load", () => {
      if (latestPreviewPayload !== initialPreviewPayload) {
        sendPreviewUpdate();
      }
    });

    const liveNote = h(
      "p",
      "live-note",
      "Draft changes appear here immediately. Save them to apply.",
    );
    const refreshBtn = h("button", "refresh-btn", "Refresh preview");
    refreshBtn.type = "button";
    refreshBtn.addEventListener("click", () => {
      showPreview(
        location_id,
        display_type,
        widget_setting_id,
        elementId,
        latestPreviewPayload,
      );
    });

    const previewHead = h("div", "preview-head");
    previewHead.append(h("h2", "", "Preview"), refreshBtn);
    previewBox.replaceChildren(previewHead, liveNote, iframe);
  }

  // Drafts are sent only to GHL with a short-lived render payload; only Save
  // changes write to WidgetSetting. Draft settings are not stored in elementStore.
  function renderSettings(data, location_id, display_type) {
    activeIds = {
      location_id,
      display_type,
      widget_setting_id: data.widget_settings.id,
    };
    confirmedSettings = { ...data.widget_settings };
    const panel = createSettingsPanel({
      settings: data.widget_settings,
      place: data.place,
      save: (fields) =>
        updateWidgetSettings(
          location_id,
          display_type,
          fields,
          data.widget_settings.id,
        ),
      onSaved: (confirmed) => {
        confirmedSettings = { ...confirmed };
        clearTimeout(ghlDraftTimer);
        emitToGHL({
          location_id,
          display_type,
          widget_setting_id: data.widget_settings.id,
        });
      },
      onDraftChange: (draftSettings) => {
        window.clearTimeout(previewTimer);
        latestPreviewPayload = {
          ...data,
          widget_settings: draftSettings,
        };
        scheduleGHLDraft(latestPreviewPayload);
        previewTimer = setTimeout(() => sendPreviewUpdate(), 100);
      },
    });
    settingsBox.replaceChildren(panel.el);
  }

  async function search() {
    const location_id = location.input.value.trim();
    // const widget_setting_id = setting.input.value.trim();

    // if (!location_id || !widget_setting_id) {
    if (!location_id) {
      return setStatus(
        new InstallationError("missing_identifiers").message,
        "is-error",
      );
    }
    // if (!isUuid(widget_setting_id)) {
    //   return setStatus(
    //     "The Widget ID should look like 0b1d6c2e-0000-4000-8000-000000000001. Copy it again from the Installation page.",
    //     "is-error",
    //   );
    // }

    searchButton.disabled = true;
    setStatus("Checking…", "is-busy");

    try {
      const data = await verifyInstallation(location_id, {
        available_display_types: true,
      });
      const types = data.available_display_types || [];

      displayTypeSelect.setOptions([]);
      if (!types.length) {
        displayType.hidden = true;
        applyButton.hidden = true;
        setStatus(
          "No display configurations are available. Check if you are connected to a place.",
          "is-error",
        );
        return;
      }

      displayTypeSelect.setOptions(
        types.map((type) => ({ label: type, value: type })),
      );
      const selectedType =
        activeIds?.display_type || data.widget_settings?.display_type;
      if (selectedType && types.includes(selectedType)) {
        displayTypeSelect.setValue(selectedType);
      } else {
        settingsBox.replaceChildren();
        previewBox.replaceChildren();

        activeIds = null;
        confirmedSettings = null;
        latestPreviewPayload = null;

        clearTimeout(ghlDraftTimer);
        clearTimeout(previewTimer);
      }
      displayTypeSelect.setDisabled(false);
      displayType.hidden = false;
      applyButton.hidden = false;
      searchButton.hidden = true;
      location.wrap.hidden = switchingConfiguration;
      setStatus("Choose a display type, then select Apply.", "is-success");
    } catch (err) {
      console.error(err);
      const message =
        err instanceof InstallationError
          ? err.message
          : "Something went wrong.";
      setStatus(
        applied ? `${message} Your previous widget is unchanged.` : message,
        "is-error",
      );
    } finally {
      searchButton.disabled = false;
    }
  }

  async function loadConfiguration(display_type) {
    const location_id = location.input.value.trim();

    if (!location_id || !display_type) return;

    displayTypeSelect.setDisabled(true);
    applyButton.disabled = true;

    setStatus("Loading configuration...", "is-busy");

    try {
      const data = await verifyInstallation(location_id, { display_type });
      const widget_setting_id = data.widget_settings.id;
      const widget = generateWidget({
        location_id,
        display_type,
        widget_setting_id,
        element_id: elementId,
      });
      elementId = widget.elementStore.element_id;

      ghl.sendToGHL(widget);
      ghlHasDraft = false;
      applied = true;
      renderSettings(data, location_id, display_type);
      showPreview(
        location_id,
        display_type,
        widget_setting_id,
        elementId,
        data,
      );

      setConnected(true);
      setStatus("");
    } catch (err) {
      console.error(err);
      const message =
        err instanceof InstallationError
          ? err.message
          : "Something went wrong.";
      setStatus(
        applied
          ? `${message} The configuration for this widget was not saved.`
          : message,
        "is-error",
      );
      ghl.sendToGHL({ html: "", js: "", elementStore: {} });
      settingsBox.replaceChildren();
      previewBox.replaceChildren();
    } finally {
      displayTypeSelect.setDisabled(false);
      applyButton.disabled = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    search();
  });

  location.input.addEventListener("input", () => {
    switchingConfiguration = false;
    location.wrap.hidden = false;
    displayType.hidden = true;
    applyButton.hidden = true;
    displayTypeSelect.setOptions([]);
    searchButton.hidden = false;
    setStatus("");
  });

  applyButton.addEventListener("click", () => {
    loadConfiguration(displayTypeSelect.value);
  });

  changeWidgetButton.addEventListener("click", () => {
    switchingConfiguration = true;
    setConnected(false);
    location.wrap.hidden = false;
    displayType.hidden = true;
    displayTypeSelect.setOptions([]);
    applyButton.hidden = true;
    searchButton.hidden = false;
    search();
  });

  unlinkButton.addEventListener("click", () => {
    clearTimeout(ghlDraftTimer);
    ghl.sendToGHL({ html: "", js: "", elementStore: {} });
    activeIds = null;
    elementId = undefined;
    applied = false;
    ghlHasDraft = false;
    confirmedSettings = null;
    latestPreviewPayload = null;
    window.clearTimeout(previewTimer);

    location.input.value = "";
    switchingConfiguration = false;
    location.wrap.hidden = false;
    displayType.hidden = true;
    displayTypeSelect.setOptions([]);
    displayTypeSelect.setDisabled(true);
    applyButton.hidden = true;
    applyButton.disabled = false;
    searchButton.hidden = false;
    searchButton.disabled = false;
    // setting.input.value = "";

    settingsBox.replaceChildren();
    previewBox.replaceChildren();
    setStatus("Disconnected. You can connect another location.", "is-success");
    setConnected(false);
  });

  // Reopened an already-configured element: re-check and show it.
  if (saved?.location_id && saved?.display_type) {
    await loadConfiguration(saved.display_type);
  }
}
