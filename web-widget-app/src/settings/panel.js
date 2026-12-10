import { h } from "./dom.js";
import { createDropdown } from "./dropdown.js";
import { svgIcon } from "./icons.js";
import {
  CSS_COMPONENTS,
  DISPLAY_TYPE_LABELS,
  SECTIONS,
  TABS,
} from "./schema.js";

/* ----------------------------- value helpers ----------------------------- */

const display = (settings, def) => settings[def.key] ?? def.default ?? "";

// <input type="color"> only understands #rrggbb.
function toHex6(value, fallback = "#000000") {
  const v = String(value || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v;
  const m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}` : fallback;
}

let uid = 0;
const nextId = (prefix) => `${prefix}-${++uid}`;

function labelled(def, input) {
  const wrap = h("div", "sp-control");
  const label = h("label", "sp-label", def.label);
  if (input.id) label.htmlFor = input.id;
  wrap.append(label);
  return wrap;
}

/* ------------------------------- controls -------------------------------- */
/* Each builder returns { el, update(settings, force) }. `ctx.set(fields)`
 * updates the local draft; only the Save button sends a PATCH. */

function buildSegmented(def, ctx) {
  const wrap = h("div", "sp-control");
  wrap.append(h("span", "sp-label", def.label));
  const row = h("div", "sp-segmented");
  row.style.setProperty("--cols", Math.min(def.options.length, 4));

  const buttons = def.options.map((opt) => {
    const b = h("button", "sp-seg", opt.label);
    b.type = "button";
    b.addEventListener("click", () =>
      ctx.set({ [def.key]: opt.value }, { immediate: true }),
    );
    row.append(b);
    return { b, value: opt.value };
  });
  wrap.append(row);

  let marginFields = null;
  if (def.marginFields) {
    marginFields = h("div", "sp-stack");
    marginFields.append(
      h("span", "sp-label", "Position margins"),
      h("p", "sp-help", "Values are in pixels (px)."),
    );

    const grid = h("div", "sp-margin-grid");

    ["top", "bottom", "left", "right"].forEach((side) => {
      const key = `margin_${side}`;
      const field = h("div", "sp-margin-control");
      const input = h("input", "sp-margin-number");
      Object.assign(input, {
        type: "number",
        min: 0,
        max: 100,
        step: 1,
      });
      input.id = nextId("sp-margin");

      const label = h(
        "label",
        "sp-label",
        side[0].toUpperCase() + side.slice(1),
      );
      label.htmlFor = input.id;
      const inputRow = h("div", "sp-margin-input-row");
      inputRow.append(input, h("span", "sp-margin-unit", "px"));
      field.append(label, inputRow);
      grid.append(field);

      input.addEventListener("input", () => {
        if (input.value === "") return;
        const value = Math.min(
          Math.max(Math.round(Number(input.value)), 0),
          100,
        );
        input.value = String(value);
        ctx.set({ [key]: value });
      });
      input.addEventListener("blur", () => {
        if (input.value === "") {
          input.value = "0";
          ctx.set({ [key]: 0 });
        }
      });

      input.dataset.marginSide = side;
      input.dataset.marginKey = key;
    });

    marginFields.append(grid);
    wrap.append(marginFields);
  }

  return {
    el: wrap,
    update(s) {
      const current = display(s, def);
      buttons.forEach(({ b, value }) => {
        const on = current === value;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (marginFields) {
        const activeSides = String(current).split("-");
        marginFields
          .querySelectorAll("input[data-margin-side]")
          .forEach((input) => {
            input.closest(".sp-margin-control").hidden = !activeSides.includes(
              input.dataset.marginSide,
            );
            const value = Number(s[input.dataset.marginKey] ?? 0);
            const shown = Number.isFinite(value)
              ? Math.min(Math.max(value, 0), 100)
              : 0;
            if (document.activeElement !== input) input.value = String(shown);
          });
      }
    },
  };
}

function buildSelect(def, ctx) {
  const select = createDropdown({
    id: nextId("sp-select"),
    label: def.label,
    className: "sp-select",
    options: def.options,
    value: display(ctx.settings, def),
    onChange: (value) => ctx.set({ [def.key]: value }, { immediate: true }),
  });
  const wrap = labelled(def, select.trigger);
  wrap.append(select.el);
  return {
    el: wrap,
    update(s) {
      select.setValue(display(s, def));
    },
  };
}

function buildToggleRow(def, { checked, onToggle }) {
  const row = h("div", "sp-toggle-row");
  const text = h("div");
  text.append(
    h("p", "sp-toggle-title", def.label),
    h("p", "sp-help", def.description),
  );
  const sw = h("button", "sp-switch");
  sw.type = "button";
  sw.setAttribute("role", "switch");
  sw.setAttribute("aria-label", def.label);
  sw.addEventListener("click", () => onToggle());
  sw.append(h("span", "sp-switch-knob"));
  row.append(text, sw);
  return {
    el: row,
    sync(on) {
      sw.setAttribute("aria-checked", String(on));
      sw.classList.toggle("is-on", on);
    },
  };
}

function buildToggle(def, ctx) {
  const row = buildToggleRow(def, {
    onToggle: () =>
      ctx.set(
        { [def.key]: !Boolean(display(ctx.settings, def)) },
        { immediate: true },
      ),
  });
  return {
    el: row.el,
    update: (s) => row.sync(Boolean(display(s, def))),
  };
}

function buildRange(def, ctx) {
  const input = h("input", "sp-range");
  Object.assign(input, {
    type: "range",
    min: def.min,
    max: def.max,
    step: def.step || 1,
  });
  input.id = nextId("sp-range");

  const wrap = h("div", "sp-control");
  const head = h("div", "sp-range-head");
  const label = h("label", "sp-label", def.label);
  label.htmlFor = input.id;
  const value = h("span", "sp-range-value");
  head.append(label, value);
  const bounds = h("div", "sp-range-bounds");
  const suffix = def.suffix ? ` ${def.suffix}` : "";
  bounds.append(
    h("span", "", `${def.min}${suffix}`),
    h("span", "", `${def.max}${suffix}`),
  );
  wrap.append(head, input, bounds);

  input.addEventListener("input", () => {
    const n = Math.min(Math.max(Number(input.value), def.min), def.max);
    if (Number.isNaN(n)) return;
    value.textContent = `${n}${suffix}`;
    ctx.set({ [def.key]: n });
  });

  return {
    el: wrap,
    update(s) {
      const n = Number(display(s, def));
      const shown = Number.isFinite(n)
        ? Math.min(Math.max(n, def.min), def.max)
        : def.min;
      input.value = String(shown);
      value.textContent = `${shown}${suffix}`;
    },
  };
}

function buildColor(def, ctx) {
  const wrap = h("div", "sp-control");
  const id = nextId("sp-color");
  const row = h("div", "sp-color-row");
  const picker = h("input", "sp-color-picker");
  picker.type = "color";
  picker.setAttribute("aria-label", `${def.label} color`);
  const text = h("input", "sp-color-text");
  Object.assign(text, {
    type: "text",
    id,
    spellcheck: false,
    autocomplete: "off",
    maxLength: 20,
  });
  row.append(picker, text);

  const label = h("label", "sp-label", def.label);
  label.htmlFor = id;
  wrap.append(label, row);

  let reset = null;
  if (def.resetLabel) {
    reset = h("button", "sp-link", def.resetLabel);
    reset.type = "button";
    reset.addEventListener("click", () =>
      ctx.set({ [def.key]: "" }, { immediate: true }),
    );
    wrap.append(reset);
  }
  const error = h("p", "sp-field-error");
  wrap.append(error);

  picker.addEventListener("input", () => {
    error.textContent = "";
    text.value = picker.value;
    ctx.set({ [def.key]: picker.value });
  });

  // Free text is committed on blur/Enter so half-typed colors are never sent.
  text.addEventListener("change", () => {
    const v = text.value.trim();
    if (!v && !def.allowBlank) {
      error.textContent = "Enter a color.";
      return;
    }
    error.textContent = "";
    picker.value = toHex6(v, picker.value);
    ctx.set({ [def.key]: v }, { immediate: true });
  });

  return {
    el: wrap,
    update(s, force) {
      const saved = s[def.key] ?? def.default ?? "";
      const effective =
        saved || (def.fallbackKey ? s[def.fallbackKey] : "") || "";
      if (force || document.activeElement !== text) text.value = saved;
      text.placeholder = def.fallbackKey
        ? String(s[def.fallbackKey] || "")
        : "";
      picker.value = toHex6(effective);
      if (reset) reset.hidden = !saved;
    },
  };
}

function buildMaxReviews(def, ctx) {
  // Match the admin slider while keeping its upper bound within loaded reviews.
  const rawAvailable = ctx.place?.rating_count;
  const available = rawAvailable == null ? NaN : Number(rawAvailable);
  const max = Number.isFinite(available)
    ? Math.min(Math.max(available, 1), 100)
    : 100;
  const min = Math.min(6, max);
  const suffix = " reviews";

  const input = h("input", "sp-range");
  Object.assign(input, { type: "range", min, max, step: 1 });
  input.id = nextId("sp-max-reviews");

  const wrap = h("div", "sp-control");
  const head = h("div", "sp-range-head");
  const label = h("label", "sp-label", def.label);
  label.htmlFor = input.id;
  const value = h("span", "sp-range-value");
  head.append(label, value);

  const bounds = h("div", "sp-range-bounds");
  bounds.append(
    h("span", "", `${min}${suffix}`),
    h("span", "", `${max}${suffix}`),
  );
  wrap.append(
    head,
    input,
    bounds,
    h("p", "sp-help", `${max.toLocaleString()} reviews available`),
  );

  input.addEventListener("input", () => {
    const n = Math.min(Math.max(Number(input.value), min), max);
    if (Number.isNaN(n)) return;
    value.textContent = `${n}${suffix}`;
    ctx.set({ [def.key]: n });
  });

  return {
    el: wrap,
    update(s) {
      const current = Number(s[def.key] ?? 12);
      const shown = Number.isFinite(current)
        ? Math.min(Math.max(current, min), max)
        : min;
      input.value = String(shown);
      value.textContent = `${shown}${suffix}`;
    },
  };
}

function buildCustomHeight(def, ctx) {
  const wrap = h("div", "sp-stack");
  const toggle = buildToggleRow(def, {
    onToggle: () => {
      const on = !ctx.settings.enable_custom_height;
      ctx.set(
        {
          enable_custom_height: on,
          viewport_height: on ? (ctx.settings.viewport_height ?? 300) : null,
        },
        { immediate: true },
      );
    },
  });

  const field = h("div", "sp-control");
  const id = nextId("sp-height");
  const label = h(
    "label",
    "sp-label",
    "Set the height for the review container",
  );
  label.htmlFor = id;
  const row = h("div", "sp-inline");
  const input = h("input", "sp-number");
  Object.assign(input, {
    type: "number",
    min: 200,
    step: 1,
    placeholder: "Auto",
    id,
  });
  row.append(input, h("span", "sp-unit", "px"));
  field.append(
    label,
    row,
    h(
      "p",
      "sp-help",
      "Enter a value between 300px and 600px for the best view.",
    ),
  );

  input.addEventListener("input", () => {
    const raw = input.value;
    ctx.set({ viewport_height: raw === "" ? null : Number(raw) });
  });

  wrap.append(toggle.el, field);
  return {
    el: wrap,
    update(s, force) {
      const on = Boolean(s.enable_custom_height);
      toggle.sync(on);
      field.hidden = !on;
      if (force || document.activeElement !== input)
        input.value = s.viewport_height ?? "";
    },
  };
}

const CSS_MAX_CHARACTERS = 1000;
const CSS_MAX_LINES = 100;

// Same limits the API enforces, so we never send CSS we know will be rejected.
function localCssError(css) {
  if (Array.from(css).length > CSS_MAX_CHARACTERS) {
    return `CSS must be ${CSS_MAX_CHARACTERS} characters or fewer.`;
  }
  if (css.split(/\r\n|\r|\n/).length > CSS_MAX_LINES) {
    return `CSS must be ${CSS_MAX_LINES} lines or fewer.`;
  }
  return "";
}

function buildCustomCss(def, ctx) {
  const wrap = h("div", "sp-css");
  wrap.append(h("p", "sp-help", "Select a component to add its CSS selector."));

  const chips = h("div", "sp-chips");
  const area = h("textarea", "sp-textarea");
  Object.assign(area, {
    rows: 8,
    spellcheck: false,
    placeholder: ".ghl-rw-card {\n  \n}",
  });
  area.setAttribute("aria-label", def.label);

  const error = h("p", "sp-error");
  error.setAttribute("role", "alert");
  error.hidden = true;
  const count = h("p", "sp-count");

  /*
   * `dirty` = the box holds text the database has not confirmed yet. While it
   * is true the panel must never overwrite the box (refreshes, rollbacks and
   * "adopt what the server stored" would otherwise wipe what the user typed).
   * Like the admin editor, a rejected draft stays in the box with its error.
   */
  let dirty = false;
  let serverError = "";

  function render() {
    const css = area.value;
    const message = localCssError(css) || serverError;
    error.textContent = message;
    error.hidden = !message;
    area.classList.toggle("is-invalid", Boolean(message));
    area.setAttribute("aria-invalid", String(Boolean(message)));
    const chars = Array.from(css).length;
    const lines = css.split(/\r\n|\r|\n/).length;
    count.textContent = `${chars}/${CSS_MAX_CHARACTERS} characters · ${lines}/${CSS_MAX_LINES} lines`;
    count.classList.toggle(
      "is-over",
      chars > CSS_MAX_CHARACTERS || lines > CSS_MAX_LINES,
    );
  }

  function commit(opts) {
    serverError = "";
    dirty = true;
    render();
    if (localCssError(area.value)) return; // invalid: keep the draft, don't send
    ctx.set({ [def.key]: area.value }, opts);
  }

  CSS_COMPONENTS.forEach(({ label, selector }) => {
    const chip = h("button", "sp-chip", label);
    chip.type = "button";
    chip.addEventListener("click", () => {
      chips
        .querySelectorAll(".sp-chip")
        .forEach((c) => c.classList.toggle("is-active", c === chip));
      const current = area.value.trimEnd();
      const prefix = `${current}${current ? "\n\n" : ""}.${selector} {\n  `;
      area.value = `${prefix}\n}`;
      commit({ immediate: true });
      // Put the caret between the braces, ready to type.
      area.focus();
      area.setSelectionRange(prefix.length, prefix.length);
    });
    chips.append(chip);
  });

  // Keep the accepted value in the local draft until Save changes is clicked.
  area.addEventListener("input", () => commit());
  wrap.append(chips, area, error, count);
  render();

  return {
    el: wrap,
    keepDraft: true,
    // The panel reports a failed save here instead of rolling the box back.
    showError(message) {
      serverError = String(message || "Could not save this CSS.").replace(
        /^custom css:\s*/i,
        "",
      );
      render();
    },
    // The panel reports a confirmed save; `savedValue` is what was stored.
    saved(savedValue) {
      if (area.value === savedValue) {
        dirty = false;
        serverError = "";
        render();
      }
    },
    update(s) {
      const incoming = s[def.key] ?? "";
      if (dirty && area.value !== incoming) return;
      dirty = false;
      if (document.activeElement !== area) area.value = incoming;
      render();
    },
  };
}

function buildSubhead(def) {
  return { el: h("h4", "sp-acc-subhead", def.title), update() {} };
}

const BUILDERS = {
  segmented: buildSegmented,
  select: buildSelect,
  toggle: buildToggle,
  range: buildRange,
  color: buildColor,
  maxReviews: buildMaxReviews,
  customHeight: buildCustomHeight,
  customCss: buildCustomCss,
  subhead: buildSubhead,
};

/* ------------------------------- accordion ------------------------------- */
/* Uses the shared `sp-acc*` classes (same ones as the React admin app). */

function buildAccordion(section, onToggle) {
  const key = nextId("sp-acc");
  const el = h("div", "sp-acc");

  const heading = h("h3", "sp-acc-heading");
  const trigger = h("button", "sp-acc-trigger");
  trigger.type = "button";
  trigger.id = `${key}-trigger`;
  trigger.setAttribute("aria-controls", `${key}-panel`);

  const head = h("span", "sp-acc-head");
  const icon = h(
    "span",
    `sp-acc-icon${section.tone ? ` sp-acc-icon--${section.tone}` : ""}`,
  );
  icon.append(svgIcon(section.icon || "sliders"));
  const text = h("span", "sp-acc-text");
  text.append(h("span", "sp-acc-title", section.title));
  if (section.description)
    text.append(h("span", "sp-acc-desc", section.description));
  head.append(icon, text);
  trigger.append(head, svgIcon("chevron", "sp-acc-chevron"));
  trigger.addEventListener("click", () => onToggle(section));
  heading.append(trigger);

  const panel = h("div", "sp-acc-panel");
  panel.id = `${key}-panel`;
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-labelledby", trigger.id);
  const body = h("div", "sp-acc-body");
  panel.append(body);

  el.append(heading, panel);

  return {
    el,
    body,
    setOpen(open) {
      el.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
    },
  };
}

/* -------------------------------- the panel ------------------------------- */

/*
 * createSettingsPanel({ settings, place, save, onSaved })
 *   settings  widget_settings from the installation response (DB values)
 *   place     the Google place (used for the review-count limit)
 *   save      async (changedFields) => savedSettings   (PATCH to the API)
 *   onSaved   called after a save succeeds
 *
 * Returns { el }. Nothing is stored in GHL's elementStore: the database stays
 * the source of truth and the widget re-fetches it after a save.
 */
export function createSettingsPanel({
  settings,
  place,
  save,
  onSaved = () => {},
  onDraftChange = () => {},
}) {
  // `open` = the expanded accordion id per tab (one at a time; first one by default).
  const state = {
    settings: { ...settings },
    confirmed: { ...settings },
    tab: TABS[0].id,
    open: Object.fromEntries(
      TABS.map((t) => {
        const first = SECTIONS.find((s) => s.tab === t.id);
        return [t.id, new Set(first ? [first.id] : [])];
      }),
    ),
  };
  const dirtyKeys = new Set();
  let saving = false;
  let toastTimer = null;
  let toastElement = null;

  const root = h("section", "sp");

  function showToast(message, type) {
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    toastElement?.remove();

    toastElement = h("div", `sp-toast is-${type}`, message);
    toastElement.setAttribute("role", type === "error" ? "alert" : "status");
    toastElement.setAttribute(
      "aria-live",
      type === "error" ? "assertive" : "polite",
    );
    document.body.append(toastElement);

    toastTimer = window.setTimeout(() => {
      toastElement?.remove();
      toastElement = null;
      toastTimer = null;
    }, 3000);
  }

  /* header */
  const head = h("div", "sp-head");
  const title = h("div");
  const layout =
    DISPLAY_TYPE_LABELS[state.settings.display_type] ||
    state.settings.display_type ||
    "—";
  title.append(
    h("h2", "sp-title", "Widget settings"),
    h(
      "p",
      "sp-sub",
      `Layout: ${layout}${place?.title ? ` · ${place.title}` : ""}`,
    ),
  );

  const actions = h("div", "sp-head-actions");
  const saveButton = h("button", "sp-save", "Save changes");
  saveButton.type = "button";
  saveButton.disabled = true;
  actions.append(saveButton);
  head.append(title, actions);

  /* controls */
  const entries = []; // { def, section, built }
  const sectionEls = [];

  const ctx = {
    place,
    get settings() {
      return state.settings;
    },
    set(fields) {
      Object.assign(state.settings, fields);
      Object.keys(fields).forEach((key) => {
        if (Object.is(state.settings[key], state.confirmed[key])) {
          dirtyKeys.delete(key);
        } else {
          dirtyKeys.add(key);
        }
      });
      refresh();
      updateSaveState();
      onDraftChange({ ...state.settings });
    },
  };

  /* tabs */
  const tabBar = h("div", "sp-tabs");
  tabBar.setAttribute("role", "tablist");
  const tabButtons = TABS.map((t) => {
    const b = h("button", "sp-tab", t.label);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => {
      state.tab = t.id;
      refresh();
    });
    tabBar.append(b);
    return { b, id: t.id };
  });

  const body = h("div", "sp-body");
  SECTIONS.forEach((section) => {
    const acc = buildAccordion(section, (s) => {
      const open = state.open[s.tab];
      if (open.has(s.id)) open.delete(s.id);
      else open.add(s.id);
      refresh();
    });
    acc.el.dataset.tab = section.tab;
    section.controls.forEach((def) => {
      const built = BUILDERS[def.type](def, ctx);
      entries.push({ def, section, built });
      acc.body.append(built.el);
    });
    sectionEls.push({ section, acc });
    body.append(acc.el);
  });

  function refresh(force = false) {
    const s = state.settings;
    tabButtons.forEach(({ b, id }) => {
      b.classList.toggle("is-active", id === state.tab);
      b.setAttribute("aria-selected", String(id === state.tab));
    });
    sectionEls.forEach(({ section, acc }) => {
      acc.el.hidden =
        section.tab !== state.tab || (section.when ? !section.when(s) : false);
      acc.setOpen(state.open[section.tab].has(section.id));
    });
    entries.forEach(({ def, built }) => {
      built.el.hidden = def.when ? !def.when(s) : false;
      built.update(s, force);
    });
  }

  function updateSaveState() {
    saveButton.disabled = saving || dirtyKeys.size === 0;
  }

  saveButton.addEventListener("click", async () => {
    if (saving || dirtyKeys.size === 0) return;

    const batch = Object.fromEntries(
      [...dirtyKeys].map((key) => [key, state.settings[key]]),
    );
    saving = true;
    updateSaveState();

    try {
      const saved = await save(batch);
      state.confirmed = { ...state.confirmed, ...batch, ...saved };
      Object.keys(batch).forEach((key) => {
        if (Object.is(state.settings[key], batch[key])) {
          state.settings[key] = state.confirmed[key];
        }
        entries.forEach(({ def, built }) => {
          if (def.key === key) built.saved?.(state.confirmed[key]);
        });
      });
      Object.keys(state.settings).forEach((key) => {
        if (Object.is(state.settings[key], state.confirmed[key])) {
          dirtyKeys.delete(key);
        } else {
          dirtyKeys.add(key);
        }
      });
      refresh();
      onDraftChange({ ...state.settings });
      onSaved(state.confirmed);
      showToast("Widget settings saved successfully.", "success");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : STATUS_TEXT.error;
      Object.keys(batch).forEach((key) => {
        entries.forEach(({ def, built }) => {
          if (def.key === key && built.keepDraft) {
            built.showError?.(message);
          }
        });
      });
      showToast(message || "Failed to save settings.", "error");
    } finally {
      saving = false;
      saveButton.disabled = dirtyKeys.size === 0;
      saveButton.textContent = "Save changes";
    }
  });

  root.append(head, tabBar, body);
  refresh(true);
  return { el: root };
}
