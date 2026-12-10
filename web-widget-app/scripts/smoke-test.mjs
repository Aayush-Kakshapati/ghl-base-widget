// Runs the REAL generated widget (html + js) and the REAL builder form in jsdom
// against a local mock of GET /google_review/installation/.
// No HighLevel, browser or real API needed:   npm test
import http from "node:http";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { JSDOM } from "jsdom";
import jqueryFactory from "jquery";

const LOCATION = "loc_123";
const SETTING = "0b1d6c2e-0000-4000-8000-000000000001";

const baseSettings = {
  id: SETTING,
  display_type: "list",
  background_color: "#fafafa",
  text_color: "#111111",
  star_color: "#ff0000",
  border_color: "#cccccc",
  card_padding: 20,
  font_size: 15,
  grid_spacing: 8,
  min_rating: 4,
  show_reviews_with_text: true,
  max_reviews: 2,
  loading_choice: "scroll",
  review_text_display: "scroll",
  review_text_limit: 10,
};
const reviews = [
  { id: "1", rating: 5, name: "Alice", review: "Great!", thumbnail: "https://example.com/a.png", link: "https://g.co/1" },
  { id: "2", rating: 2, name: "Low rating", review: "Nope" },                    // filtered: min_rating
  { id: "3", rating: 5, name: "No text", review: "" },                           // filtered: no text
  { id: "4", rating: 4, name: "Bob", review: "<img src=x onerror=window.__pwned=1>", link: "javascript:alert(1)" },
  { id: "5", rating: 5, name: "Carol", review: "Cut by max_reviews" },           // cut: max_reviews
];
const place = { id: "p1", place_id: "cid1", title: "Acme Dental", rating: "4.7", rating_count: 120, thumbnailUrl: "https://example.com/place.png", location: LOCATION };

// ---- mock /installation/ (same error codes as InstallationView) ----
let overrides = {};
let requests = [];
let settingsRequests = [];
let forced = null; // { status, body } to force a response
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "PATCH" && url.pathname.endsWith("/google-review/widget-settings/")) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    settingsRequests.push({ pathname: url.pathname, body });
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "application/json");
    if (forced) {
      res.statusCode = forced.status;
      return res.end(forced.raw ?? JSON.stringify(forced.body));
    }
    return res.end(JSON.stringify({ ...baseSettings, ...body }));
  }
  requests.push(Object.fromEntries(url.searchParams));
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  if (forced) {
    res.statusCode = forced.status;
    return res.end(forced.raw ?? JSON.stringify(forced.body));
  }
  res.end(JSON.stringify({
    place,
    widget_settings: { ...baseSettings, ...overrides },
    reviews: overrides.__reviews || reviews,
  }));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const installation_url = `http://127.0.0.1:${port}/google_review/installation/`;

const vite = await createServer({
  server: { middlewareMode: true }, appType: "custom", logLevel: "silent",
  define: {
    "import.meta.env.DEV": "false",
    "import.meta.env.VITE_API_BASE_URL": JSON.stringify(`http://127.0.0.1:${port}`),
  },
});
const { generateWidget } = await vite.ssrLoadModule("/src/widget/generateWidget.js");
const { updateWidgetSettings } = await vite.ssrLoadModule("/src/settings/api.js");

const openWindows = [];
function boot(widget, { withJQuery = true, scrollHeight } = {}) {
  const dom = new JSDOM(`<!doctype html><html><head></head><body>${widget.html}</body></html>`, {
    url: "https://customer-site.example/",
    runScripts: "outside-only",
  });
  const { window } = dom;
  if (scrollHeight !== undefined) {
    Object.defineProperty(window.HTMLElement.prototype, "scrollHeight", { get: () => scrollHeight });
  }
  if (withJQuery) window.jQuery = window.$ = jqueryFactory(window);
  window.eval(widget.js);
  openWindows.push(window);
  return dom;
}
const waitFor = async (fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return; await new Promise((r) => setTimeout(r, 20)); }
  throw new Error("timed out waiting for condition");
};

let failed = 0;
async function test(name, fn) {
  overrides = {}; requests = []; settingsRequests = []; forced = null;
  try { await fn(); console.log("  ok  ", name); }
  catch (e) { failed++; console.log("  FAIL", name, "\n      ", e.message); }
  // jsdom windows with autoplay timers keep firing after a test ends unless stopped first.
  while (openWindows.length) {
    const window = openWindows.pop();
    try {
      window.document.body.innerHTML = ""; // triggers the widget's own MutationObserver cleanup
      await new Promise((r) => setTimeout(r, 10));
    } finally {
      window.close();
    }
  }
}
const widget = generateWidget({ location_id: LOCATION, widget_setting_id: SETTING, installation_url });
async function render(o = {}, bootOpts) {
  overrides = o;
  const dom = boot(widget, bootOpts);
  const doc = dom.window.document;
  await waitFor(() => doc.querySelector(".ghl-rw-header"));
  return { dom, doc, win: dom.window };
}

console.log("\nwidget");
await test("settings PATCH uses the backend route and includes the location id", async () => {
  const saved = await updateWidgetSettings(LOCATION, { background_color: "#123456" });
  assert.equal(settingsRequests.length, 1);
  assert.equal(settingsRequests[0].pathname, "/google-review/widget-settings/");
  assert.deepEqual(settingsRequests[0].body, {
    location_id: LOCATION,
    background_color: "#123456",
  });
  assert.equal(saved.background_color, "#123456");
});

await test("generateWidget returns html/js/elementStore with ids only", () => {
  assert.deepEqual(Object.keys(widget).sort(), ["elementStore", "html", "js"]);
  assert.deepEqual(Object.keys(widget.elementStore).sort(), ["element_id", "location_id", "widget_setting_id"]);
  assert.ok(widget.html.includes(`id="${widget.elementStore.element_id}"`));
  assert.ok(!widget.js.includes("Alice"), "reviews must not be baked in");
  assert.ok(!/<\/script/i.test(widget.js), "must be safe inside a <script> tag");
});

await test("local preview payload renders unsaved settings without fetching", async () => {
  const previewSettings = {
    ...baseSettings,
    display_type: "carousel",
    animation_type: "slide",
    review_text_display: "read-more",
    review_text_limit: 5,
    custom_css: ".ghl-rw-card { color: red; }",
  };
  const previewWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    preview_payload: {
      place,
      widget_settings: previewSettings,
      reviews,
    },
  });
  const dom = boot(previewWidget);
  const doc = dom.window.document;

  await waitFor(() => doc.querySelector(".ghl-rw-header"));
  assert.equal(requests.length, 0, "local preview should not fetch saved data");
  assert.equal(
    doc.querySelector(".ghl-rw-root").style.getPropertyValue("--ghl-rw-bg"),
    previewSettings.background_color,
  );
  assert.equal(
    doc.querySelector(".ghl-rw-readmore").getAttribute("aria-expanded"),
    "false",
  );
  assert.ok(
    [...doc.querySelectorAll(".ghl-rw-root style")].some((style) =>
      style.textContent.includes("color: red"),
    ),
  );
});

await test("GHL preview payload does not render reviews hidden from the widget", async () => {
  const previewWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    preview_payload: {
      place,
      widget_settings: baseSettings,
      reviews: [
        {
          id: "hidden",
          rating: 5,
          name: "Hidden reviewer",
          review: "This review must not appear.",
          show_review: false,
        },
        ...reviews,
      ],
    },
  });
  const dom = boot(previewWidget);
  const doc = dom.window.document;

  await waitFor(() => doc.querySelector(".ghl-rw-header"));
  assert.deepEqual(
    [...doc.querySelectorAll(".ghl-rw-name")].map((node) => node.textContent),
    ["Alice", "Bob"],
  );
  assert.equal(doc.body.textContent.includes("Hidden reviewer"), false);
});

await test("local preview updates settings in place from its parent", async () => {
  const previewWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    preview_payload: {
      place,
      widget_settings: baseSettings,
      reviews,
    },
  });
  const dom = boot(previewWidget);
  const { window } = dom;
  await waitFor(() => window.document.querySelector(".ghl-rw-header"));

  window.dispatchEvent(
    new window.MessageEvent("message", {
      source: window.parent,
      data: {
        type: "ghl-rw-preview-update",
        payload: {
          place,
          widget_settings: { ...baseSettings, background_color: "#123456" },
          reviews,
        },
      },
    }),
  );

  assert.equal(
    window.document
      .querySelector(".ghl-rw-root")
      .style.getPropertyValue("--ghl-rw-bg"),
    "#123456",
  );
  assert.equal(requests.length, 0, "preview updates should not fetch data");
});

await test("open widget panels stay open across live settings updates", async () => {
  const cases = [
    {
      settings: { ...baseSettings, display_type: "floating" },
      triggerSelector: ".ghl-rw-floating-trigger",
      panelSelector: ".ghl-rw-floating-panel",
      isOpen: (panel) => panel.classList.contains("is-open"),
    },
    {
      settings: { ...baseSettings, display_type: "summary" },
      triggerSelector: ".ghl-rw-summary",
      panelSelector: ".ghl-rw-slide-overlay",
      isOpen: (panel) => panel.classList.contains("is-open"),
    },
  ];

  for (const testCase of cases) {
    const previewWidget = generateWidget({
      location_id: LOCATION,
      widget_setting_id: SETTING,
      preview_payload: {
        place,
        widget_settings: testCase.settings,
        reviews,
      },
    });
    const dom = boot(previewWidget);
    const { window } = dom;
    const { document } = window;

    await waitFor(() => document.querySelector(testCase.triggerSelector));
    document.querySelector(testCase.triggerSelector).click();

    const updatedSettings = {
      ...testCase.settings,
      background_color: "#123456",
    };
    window.dispatchEvent(
      new window.MessageEvent("message", {
        source: window.parent,
        data: {
          type: "ghl-rw-preview-update",
          payload: { place, widget_settings: updatedSettings, reviews },
        },
      }),
    );

    const trigger = document.querySelector(testCase.triggerSelector);
    const panel = document.querySelector(testCase.panelSelector);

    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.ok(testCase.isOpen(panel));

    document.body.dispatchEvent(
      new window.MouseEvent("pointerdown", { bubbles: true }),
    );

    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.equal(testCase.isOpen(panel), false);
  }
});

await test("temporary GHL draft payload renders immediately and expires to live data", async () => {
  const previewWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    preview_payload: {
      place,
      widget_settings: { ...baseSettings, background_color: "#123456" },
      reviews,
    },
    preview_payload_expires_at: Date.now() + 10000,
  });
  const previewDom = boot(previewWidget);
  const previewDoc = previewDom.window.document;

  await waitFor(() => previewDoc.querySelector(".ghl-rw-header"));
  assert.equal(requests.length, 0, "current draft data should avoid a refetch");
  assert.equal(
    previewDoc
      .querySelector(".ghl-rw-root")
      .style.getPropertyValue("--ghl-rw-bg"),
    "#123456",
  );
  assert.equal(
    previewDoc.querySelector(".ghl-rw-status-loading"),
    null,
    "current draft data should not show a loading state",
  );

  const expiredWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    preview_payload: {
      place,
      widget_settings: { ...baseSettings, background_color: "#123456" },
      reviews,
    },
    preview_payload_expires_at: Date.now() - 1,
  });
  const expiredDom = boot(expiredWidget);
  await waitFor(() =>
    expiredDom.window.document.querySelector(".ghl-rw-header"),
  );
  assert.equal(requests.length, 1, "expired drafts should fetch current data");
  assert.equal(
    expiredDom.window.document
      .querySelector(".ghl-rw-root")
      .style.getPropertyValue("--ghl-rw-bg"),
    baseSettings.background_color,
  );
});

await test("versioned widget drafts overlay saved settings until they expire", async () => {
  const draftWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    version: 123,
    draft_settings: { background_color: "#654321" },
    draft_expires_at: Date.now() + 10000,
  });
  const draftDom = boot(draftWidget);
  await waitFor(() => draftDom.window.document.querySelector(".ghl-rw-header"));
  assert.equal(
    draftDom.window.document.querySelector(".ghl-rw-root").style.getPropertyValue("--ghl-rw-bg"),
    "#654321",
  );
  assert.equal(requests[0].v, "123");

  const expiredWidget = generateWidget({
    location_id: LOCATION,
    widget_setting_id: SETTING,
    draft_settings: { background_color: "#654321" },
    draft_expires_at: Date.now() - 1,
  });
  const expiredDom = boot(expiredWidget);
  await waitFor(() => expiredDom.window.document.querySelector(".ghl-rw-header"));
  assert.equal(
    expiredDom.window.document.querySelector(".ghl-rw-root").style.getPropertyValue("--ghl-rw-bg"),
    baseSettings.background_color,
  );
});

await test("element_id stays stable when passed back in", () => {
  const again = generateWidget({ location_id: LOCATION, widget_setting_id: SETTING, element_id: widget.elementStore.element_id });
  assert.equal(again.elementStore.element_id, widget.elementStore.element_id);
});

await test("fetches /installation/ with both ids; applies rating / text / max filters", async () => {
  const { doc } = await render();
  assert.deepEqual(requests[0], { location_id: LOCATION, widget_setting_id: SETTING });
  assert.deepEqual([...doc.querySelectorAll(".ghl-rw-name")].map((n) => n.textContent), ["Alice", "Bob"]);
  assert.equal(doc.querySelector(".ghl-rw-root").getAttribute("data-display-type"), "list");
});

await test("header matches PlaceHeading structure and rating details", async () => {
  const { doc } = await render();
  const header = doc.querySelector(".ghl-rw-header");
  assert.equal(header.classList.contains("ghl-rw-header--center"), true);
  assert.deepEqual(
    [...header.children].map((child) => child.classList[0]),
    ["ghl-rw-thumbnail", "ghl-rw-content"],
  );
  assert.equal(header.querySelector(".ghl-rw-thumbnail").getAttribute("alt"), "Acme Dental");
  assert.equal(header.querySelector(".ghl-rw-content > h2").textContent, "Acme Dental");
  assert.equal(doc.querySelector(".ghl-rw-place").textContent, "Acme Dental");
  const labels = [...doc.querySelectorAll(".ghl-rw-meta-label")].map((n) => n.textContent);
  assert.deepEqual(labels, ["Reviews"]);
  assert.equal(doc.querySelector(".ghl-rw-meta-item .font-semibold").textContent, "4.7");
  assert.equal(doc.querySelector(".ghl-rw-count").textContent, "120");
  assert.equal(doc.querySelectorAll(".ghl-rw-meta .ghl-rw-star.is-on").length, 5); // round(4.7) = 5
  assert.equal(doc.querySelectorAll(".ghl-rw-meta .ghl-rw-star svg").length, 5);
});

await test("rating displays omit a trailing .0 and retain decimal values", async () => {
  const cases = [
    { settings: { display_type: "list" }, selector: ".ghl-rw-header-text" },
    { settings: { display_type: "summary" }, selector: ".ghl-rw-slide-rating" },
    {
      settings: { display_type: "floating" },
      selector: ".ghl-rw-floating-summary",
      startsWith: "4 ·",
    },
    {
      settings: { display_type: "floating", floating_type: "card" },
      selector: ".ghl-rw-card-widget-average",
    },
    {
      settings: { display_type: "floating", floating_type: "rating_badge" },
      selector: ".ghl-rw-badge-average",
    },
  ];

  for (const testCase of cases) {
    const widget = generateWidget({
      location_id: LOCATION,
      widget_setting_id: SETTING,
      preview_payload: {
        place: { ...place, rating: "4.0" },
        widget_settings: { ...baseSettings, ...testCase.settings },
        reviews,
      },
    });
    const { document } = boot(widget).window;

    await waitFor(() => document.querySelector(testCase.selector));
    const value = document.querySelector(testCase.selector).textContent;

    if (testCase.startsWith) {
      assert.ok(value.startsWith(testCase.startsWith), value);
    } else {
      assert.equal(value, "4");
    }
  }

});

await test("right-aligned header matches PlaceHeading image order", async () => {
  const { doc } = await render({ heading_alignment: "right" });
  const header = doc.querySelector(".ghl-rw-header");
  assert.equal(header.classList.contains("ghl-rw-header--right"), true);
  assert.deepEqual(
    [...header.children].map((child) => child.classList[0]),
    ["ghl-rw-content", "ghl-rw-thumbnail"],
  );
  assert.equal(
    header.querySelector(".ghl-rw-content").classList.contains("items-end"),
    true,
  );
});

await test("settings become CSS variables (numbers -> px)", async () => {
  const { doc } = await render();
  const st = doc.querySelector(".ghl-rw-root").style;
  assert.equal(st.getPropertyValue("--ghl-rw-bg"), "#fafafa");
  assert.equal(st.getPropertyValue("--ghl-rw-star"), "#ff0000");
  assert.equal(st.getPropertyValue("--ghl-rw-padding"), "20px");
  assert.equal(st.getPropertyValue("--ghl-rw-gap"), "8px");
  assert.equal(st.getPropertyValue("--ghl-rw-font-size"), "15px");
});

await test("review text is escaped and unsafe links are dropped (XSS)", async () => {
  const { doc, win } = await render();
  const [alice, bob] = doc.querySelectorAll(".ghl-rw-card");
  assert.equal(bob.querySelector(".ghl-rw-text").textContent, "<img src=x onerror=window.__pwned=1>");
  assert.equal(bob.querySelector(".ghl-rw-text img"), null);
  assert.equal(bob.querySelector(".ghl-rw-link"), null, "javascript: link must not render");
  assert.equal(win.__pwned, undefined);
  assert.equal(alice.querySelector(".ghl-rw-link").getAttribute("rel"), "noopener noreferrer");
});

await test("avatar: thumbnail uses no-referrer; falls back to the initial", async () => {
  const { doc } = await render();
  const [alice, bob] = doc.querySelectorAll(".ghl-rw-card");
  assert.equal(alice.querySelector("img.ghl-rw-avatar").getAttribute("referrerpolicy"), "no-referrer");
  assert.equal(bob.querySelector(".ghl-rw-avatar-initial").textContent, "B");
});

await test("review_text_display=truncate cuts at review_text_limit", async () => {
  const long = { id: "9", rating: 5, name: "Long", review: "abcdefghijklmnopqrstuvwxyz" };
  const { doc } = await render({ review_text_display: "truncate", review_text_limit: 10, __reviews: [long] });
  assert.equal(doc.querySelector(".ghl-rw-text").textContent, "abcdefghij...");
});

await test("review_text_display=read-more toggles Read More / Read Less", async () => {
  const long = { id: "9", rating: 5, name: "Long", review: "abcdefghijklmnopqrstuvwxyz".repeat(40) };
  const { doc } = await render({ review_text_display: "read-more", review_text_limit: 10, fixed_item_height: true, __reviews: [long] });
  const p = doc.querySelector(".ghl-rw-text");
  const wrap = p.closest(".ghl-rw-review-text-wrap");
  const content = wrap.querySelector(".ghl-rw-review-text-content");
  const btn = wrap.querySelector(".ghl-rw-readmore");
  assert.equal(btn.textContent, "Read More");
  assert.equal(btn.getAttribute("aria-expanded"), "false");
  assert.equal(p.classList.contains("is-scroll"), false);
  assert.equal(btn.parentElement, wrap, "Read More is separate from the review text");
  assert.ok(wrap.classList.contains("is-fixed-height"));
  assert.equal(content.classList.contains("custom-scrollbar"), false);
  assert.ok(p.textContent.startsWith("abcdefghij..."));
  assert.match(
    doc.querySelector("style").textContent,
    /\.ghl-rw-review-text-wrap\.has-read-more\.is-fixed-height:not\(\.is-expanded\) \.ghl-rw-text\s*\{[^}]*-webkit-line-clamp:\s*4/s,
  );
  btn.click();
  assert.equal(btn.textContent, "Read Less");
  assert.equal(btn.getAttribute("aria-expanded"), "true");
  assert.ok(wrap.classList.contains("is-expanded"));
  assert.equal(btn.parentElement, wrap, "Read Less stays outside the scrolling content");
  assert.equal(content.classList.contains("custom-scrollbar"), true);
  assert.ok(p.textContent.includes(long.review));
  assert.match(
    doc.querySelector("style").textContent,
    /\.ghl-rw-review-text-wrap\.has-read-more\.is-expanded \.ghl-rw-review-text-content\s*\{[^}]*max-height:\s*300px/s,
  );
  assert.match(
    doc.querySelector("style").textContent,
    /\.custom-scrollbar::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*#94a3b8/s,
  );
  btn.click();
  assert.equal(btn.textContent, "Read More");
  assert.equal(btn.parentElement, wrap, "Read More stays separate after collapsing");
  assert.equal(wrap.classList.contains("is-expanded"), false);
});

await test("read-more text is not line-clamped when item height is automatic", async () => {
  const long = { id: "10", rating: 5, name: "Long", review: "abcdefghijklmnopqrstuvwxyz".repeat(40) };
  const { doc } = await render({ review_text_display: "read-more", review_text_limit: 10, __reviews: [long] });
  assert.ok(
    !doc
      .querySelector(".ghl-rw-review-text-wrap")
      .classList.contains("is-fixed-height"),
  );
  assert.match(
    doc.querySelector("style").textContent,
    /\.ghl-rw-review-text-wrap\.has-read-more\.is-fixed-height:not\(\.is-expanded\) \.ghl-rw-text\s*\{/,
  );
});

await test("review_text_display=scroll (default) adds the scroll class", async () => {
  const { doc } = await render();
  assert.ok(doc.querySelector(".ghl-rw-text").classList.contains("is-scroll"));
});

await test("scroll mode limits the initial viewport in list, grid, and carousel", async () => {
  const long = {
    id: "scroll-limit",
    rating: 5,
    name: "Long review",
    review: "abcdefghijklmnopqrstuvwxyz",
  };

  for (const display_type of ["list", "grid", "carousel"]) {
    const { doc } = await render({
      display_type,
      review_text_display: "scroll",
      review_text_limit: 10,
      __reviews: [long],
    });
    const wrapper = doc.querySelector(".ghl-rw-review-text-wrap");

    assert.ok(wrapper, `${display_type} should render the review text wrapper`);
    assert.ok(
      wrapper.classList.contains("is-scroll-limited"),
      `${display_type} should enable scrolling past the character limit`,
    );
    assert.equal(wrapper.getAttribute("data-scroll-limit"), "10");
    assert.equal(
      wrapper.querySelector(".ghl-rw-text").textContent,
      long.review,
      "scroll mode should keep the full review available",
    );
  }
});

await test("grid cards retain fixed dimensions and carousel cards fit their container", async () => {
  const { doc } = await render();
  const css = doc.querySelector("style").textContent;
  assert.match(css, /\.ghl-rw-root\s*\{\s*padding:\s*24px;/s);
  assert.match(css, /@media \(max-width: 1023px\)[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 425px\)[\s\S]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 425px\)[\s\S]*--carousel-items-per-view: 2 !important/);
  assert.match(css, /@media \(max-width: 379px\)[\s\S]*--carousel-items-per-view: 1 !important/);
  assert.match(css, /\.ghl-rw-root\[data-display-type="grid"\] \.ghl-rw-card\s*\{\s*height: 300px !important;/s);
  assert.doesNotMatch(css, /\.ghl-rw-root\[data-display-type="carousel"\] \.ghl-rw-card\s*\{\s*height: 300px !important/s);
  assert.match(css, /\.ghl-rw-root\[data-display-type="carousel"\] \.ghl-rw-card\s*\{\s*height: 100% !important/s);
  assert.match(css, /\.ghl-rw-root\[data-display-type="carousel"\]\s*\{\s*display: flex;/s);
  assert.match(css, /\.ghl-rw-root\[data-display-type="carousel"\] > \.ghl-rw-content-wrap > \.ghl-rw-content\s*\{[^}]*height: 100%;/s);
  assert.match(css, /font-size: 12px !important/);
});

await test("fixed_item_height sets 200px cards", async () => {
  const { doc } = await render({ fixed_item_height: true });
  assert.equal(doc.querySelector(".ghl-rw-card").style.height, "200px");
});

await test("fixed-height line clamp only applies to truncate text mode", async () => {
  const truncated = await render({
    fixed_item_height: true,
    review_text_display: "truncate",
  });
  assert.ok(
    truncated.doc
      .querySelector(".ghl-rw-card")
      .classList.contains("is-text-truncate"),
  );
  assert.match(
    truncated.doc.querySelector("style").textContent,
    /\.ghl-rw-card\.is-fixed-height\.is-text-truncate \.ghl-rw-text\s*\{[^}]*-webkit-line-clamp:\s*4/s,
  );

  const scrolling = await render({
    fixed_item_height: true,
    review_text_display: "scroll",
  });
  assert.ok(
    !scrolling.doc
      .querySelector(".ghl-rw-card")
      .classList.contains("is-text-truncate"),
  );
});

await test("enable_custom_height: fixed viewport_height and scrolls", async () => {
  const { doc } = await render({ enable_custom_height: true, viewport_height: 220 });
  const box = doc.querySelector(".ghl-rw-content");
  assert.equal(box.style.height, "220px");
  assert.ok(box.classList.contains("is-scroll"));
});

await test("loading_choice=view-more: clips to viewport_height and toggles", async () => {
  const { doc } = await render({ loading_choice: "view-more", viewport_height: 200 }, { scrollHeight: 900 });
  const box = doc.querySelector(".ghl-rw-content");
  const btn = doc.querySelector(".ghl-rw-toggle");
  assert.equal(box.style.height, "200px");
  assert.ok(box.classList.contains("is-clip"));
  assert.equal(btn.getAttribute("aria-label"), "View more reviews");
  btn.click();
  assert.equal(box.style.height, "auto");
  assert.ok(!box.classList.contains("is-clip"));
  assert.equal(btn.getAttribute("aria-label"), "View less reviews");
  btn.click();
  assert.equal(box.style.height, "200px");
});

await test("loading_choice=view-more: no toggle when content already fits", async () => {
  const { doc } = await render({ loading_choice: "view-more", viewport_height: 300 }, { scrollHeight: 100 });
  assert.equal(doc.querySelector(".ghl-rw-toggle"), null);
  assert.equal(doc.querySelector(".ghl-rw-content").style.height, "");
});

await test("unbuilt display_type falls back to list (with a warning)", async () => {
  const { doc } = await render({ display_type: "carousel" });
  assert.equal(doc.querySelector(".ghl-rw-root").getAttribute("data-display-type"), "carousel");
  assert.equal(doc.querySelectorAll(".ghl-rw-card").length, 2);
});

await test("card display renders the place summary", async () => {
  const { doc } = await render({ display_type: "card" });
  const card = doc.querySelector(".ghl-rw-card-widget");
  assert.ok(card);
  const info = card.querySelector(".ghl-rw-card-widget-info");
  assert.ok(info);
  assert.equal(info.querySelector(".ghl-rw-card-widget-title").tagName, "DIV");
  assert.equal(info.querySelector(".ghl-rw-card-widget-title").textContent, "Acme Dental");
  assert.equal(info.querySelector(".ghl-rw-card-widget-rating .ghl-rw-stars").children.length, 5);
  assert.equal(card.querySelector(".ghl-rw-card-widget-count").textContent, "120 reviews");
  assert.equal(card.querySelector(".ghl-rw-card-widget-average").textContent, "4.7");
  const css = doc.querySelector("style").textContent;
  assert.match(css, /\.ghl-rw-card-widget--bottom-right\s*\{[^}]*right:\s*12px;[^}]*bottom:\s*12px;/s);
  assert.match(css, /--ghl-rw-heading-weight,\s*600/);
  assert.match(css, /0 20px 25px -5px rgba\(0, 0, 0, 0\.1\)/);
});

await test("floating display renders a working review toggle", async () => {
  const { doc } = await render({ display_type: "floating" });
  const trigger = doc.querySelector(".ghl-rw-floating-trigger");
  const panel = doc.querySelector(".ghl-rw-floating-panel");
  assert.ok(trigger);
  assert.ok(panel);
  assert.ok(trigger.querySelector(".ghl-rw-floating-icon .ghl-rw-star svg"));
  assert.equal(panel.style.display, "none");
  trigger.click();
  assert.notEqual(panel.style.display, "none");
  assert.ok(trigger.querySelector(".ghl-rw-floating-icon > svg"));
  trigger.click();
  assert.equal(panel.style.display, "none");
});

await test("rating badge supports all configured positions", async () => {
  const positions = {
    "bottom-left": { bottom: "12px", left: "12px" },
    "bottom-right": { bottom: "12px", right: "12px" },
    "top-left": { top: "12px", left: "12px" },
    "top-right": { top: "12px", right: "12px" },
    left: { top: "50%", left: "12px", transform: "translateY(-50%)" },
    right: { top: "50%", right: "12px", transform: "translateY(-50%)" },
  };

  for (const [position, expected] of Object.entries(positions)) {
    const { doc, win } = await render({
      display_type: "rating_badge",
      floating_position: position,
    });
    const badge = doc.querySelector(".ghl-rw-badge");
    const style = win.getComputedStyle(badge);

    assert.ok(badge.classList.contains(`ghl-rw-badge--${position}`));
    assert.equal(style.position, "fixed");
    for (const [property, value] of Object.entries(expected)) {
      assert.equal(style[property], value, `${position} ${property}`);
    }
  }
});

await test("no reviews after filtering shows header + empty message", async () => {
  const { doc } = await render({ min_rating: 5, __reviews: [{ id: "1", rating: 1, name: "x", review: "bad" }] });
  assert.equal(doc.querySelector(".ghl-rw-status-empty").textContent, "No reviews to show yet.");
  assert.equal(doc.querySelector(".ghl-rw-count").textContent, "120");
});

await test("API error shows a neutral message (no internals leaked)", async () => {
  forced = { status: 404, body: { error: "No Google place is connected to this location", code: "place_not_connected" } };
  const dom = boot(widget);
  const doc = dom.window.document;
  await waitFor(() => doc.querySelector(".ghl-rw-status-error"));
  assert.equal(doc.querySelector(".ghl-rw-status-error").textContent, "Reviews are currently unavailable.");
});

await test("no jQuery on page: loads its own copy and does NOT take over window.$", async () => {
  overrides = {};
  const dom = boot(widget, { withJQuery: false });
  const { window } = dom;
  const script = window.document.head.querySelector("script[src*='jquery']");
  assert.ok(script, "should inject a jQuery <script>");
  assert.equal(window.jQuery, undefined);
  window.jQuery = window.$ = jqueryFactory(window); // simulate the CDN script arriving
  script.onload();
  assert.equal(window.jQuery, undefined, "page globals restored by noConflict");
  assert.equal(window.$, undefined);
  await waitFor(() => window.document.querySelector(".ghl-rw-card"));
});

await test("two widgets on one page share a single jQuery load and both render", async () => {
  const second = generateWidget({ location_id: LOCATION, widget_setting_id: SETTING, installation_url });
  const dom = new JSDOM(`<!doctype html><html><head></head><body>${widget.html}${second.html}</body></html>`,
    { url: "https://customer-site.example/", runScripts: "outside-only" });
  const { window } = dom;
  window.eval(widget.js);
  window.eval(second.js);
  const scripts = window.document.head.querySelectorAll("script[src*='jquery']");
  assert.equal(scripts.length, 1, "jQuery must be requested once, not per widget");
  window.jQuery = window.$ = jqueryFactory(window);
  scripts[0].onload();
  await waitFor(() => window.document.querySelectorAll(".ghl-rw-root .ghl-rw-card").length === 4);
});


await test("widget loads once and does not include background polling", async () => {
  const dom = boot(widget);
  await waitFor(() => dom.window.document.querySelector(".ghl-rw-card"));
  assert.equal(requests.length, 1);
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(requests.length, 1, "no extra requests happen without an explicit refresh");
  assert.doesNotMatch(widget.js, /poll_ms|ghlRwSetupPolling/);
});

/* ------------------------------------------------------------------ builder form */
console.log("\nbuilder form");
const bdom = new JSDOM(`<!doctype html><body></body>`, { url: "http://localhost:5173/", pretendToBeVisual: true });
globalThis.window = bdom.window;
globalThis.document = bdom.window.document;
Object.defineProperty(globalThis, "navigator", { value: bdom.window.navigator, configurable: true });
const { startBuilder } = await vite.ssrLoadModule("/src/builder.js");

function fakeGhl(saved = null) {
  return { sent: [], getElementStore: async () => saved, sendToGHL(w) { this.sent.push(w); } };
}
async function mount(saved) {
  const app = document.createElement("div");
  document.body.append(app);
  const ghl = fakeGhl(saved);
  await startBuilder(app, { ghl });
  const $ = (sel) => app.querySelector(sel);
  const submit = async (loc, id) => {
    $("#location_id").value = loc;
    $("#widget_setting_id").value = id;
    $("form").requestSubmit();
    await waitFor(
      () =>
        !$(".status").classList.contains("is-busy") &&
        (!$(".connected-box").hidden || $(".status").textContent),
    );
  };
  return { app, ghl, $, submit };
}

await test("shows the two fields with the Installation-page labels", async () => {
  const { app, $ } = await mount(null);
  assert.deepEqual([...app.querySelectorAll("label")].map((l) => l.textContent), ["Location ID", "Widget ID"]);
  assert.equal($("#location_id").value, "");
  assert.equal($("iframe"), null);
});

await test("empty fields: error, no request, nothing sent to HighLevel", async () => {
  const { ghl, $, submit } = await mount(null);
  await submit("", "");
  assert.equal($(".status").textContent, "Enter both the Location ID and the Widget ID.");
  assert.equal(requests.length, 0);
  assert.equal(ghl.sent.length, 0);
});

await test("malformed Widget ID is rejected client-side (the API would 500 on it)", async () => {
  const { ghl, $, submit } = await mount(null);
  await submit(LOCATION, "not-a-uuid");
  assert.ok($(".status").classList.contains("is-error"));
  assert.match($(".status").textContent, /Widget ID should look like/);
  assert.equal(requests.length, 0);
  assert.equal(ghl.sent.length, 0);
});

await test("pasted values with stray whitespace are trimmed", async () => {
  const { $, submit } = await mount(null);
  await submit(`  ${LOCATION}\n`, ` ${SETTING} `);
  assert.deepEqual(requests[0], { location_id: LOCATION, widget_setting_id: SETTING });
  assert.equal($(".connected-message").textContent, "Connected. The preview below is what will appear on your page.");
});

await test("valid values: verified, sent to HighLevel with ids, preview shown", async () => {
  const { ghl, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  assert.ok($("form"));
  assert.equal($(".setup-box").hidden, true);
  assert.equal($(".connected-box").hidden, false);
  assert.equal($(".connected-message").textContent, "Connected. The preview below is what will appear on your page.");
  assert.equal($(".unlink-btn").textContent, "Unlink");
  assert.equal(ghl.sent.length, 1);
  const { elementStore, html, js } = ghl.sent[0];
  assert.equal(elementStore.location_id, LOCATION);
  assert.equal(elementStore.widget_setting_id, SETTING);
  assert.ok(html && js);
  const srcdoc = $("iframe.preview").srcdoc;
  assert.ok(srcdoc.includes(elementStore.element_id) && srcdoc.includes("ghlBoot"));
});

await test("preferences review count uses a range and saves the selected value", async () => {
  const { app, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  app.querySelectorAll(".sp-tab")[1].click();

  const range = [...app.querySelectorAll('input[type="range"]')].find((input) =>
    input.id.startsWith("sp-max-reviews-"),
  );
  assert.ok(range);
  assert.equal(range.type, "range");
  assert.equal(range.min, "6");
  assert.equal(range.max, "100");
  assert.equal(range.value, "6", "values below the available minimum are clamped");

  range.value = "100";
  range.dispatchEvent(new bdom.window.Event("input", { bubbles: true }));
  assert.equal(
    range.closest(".sp-control").querySelector(".sp-range-value").textContent,
    "100 reviews",
  );
  $(".sp-save").click();

  await waitFor(() => settingsRequests.length === 1);
  assert.equal(settingsRequests[0].body.max_reviews, 100);
});

await test("Unlink restores the setup form", async () => {
  const { $, submit } = await mount(null);
  await submit(LOCATION, SETTING);

  $(".unlink-btn").click();

  assert.ok($("form"));
  assert.equal($(".setup-box").hidden, false);
  assert.equal($(".connected-box").hidden, true);
  assert.ok($(".hint").textContent.includes("open \"Installation\""));
});

await test("Custom CSS updates both previews and saves once", async () => {
  const { app, ghl, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  const previewFrame = $("iframe.preview");
  const previewMessages = [];
  previewFrame.contentWindow.addEventListener("message", (event) => {
    previewMessages.push(event.data);
  });
  app.querySelectorAll(".sp-tab")[1].click();

  const textarea = $(".sp-textarea");
  textarea.focus();
  textarea.value = ".ghl-rw-card {\n  color: red;\n}";
  textarea.dispatchEvent(new bdom.window.Event("input", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 500));

  assert.equal(settingsRequests.length, 0, "typing should not trigger a PATCH");
  assert.equal(textarea.value, ".ghl-rw-card {\n  color: red;\n}", "the draft should remain intact");
  await waitFor(() =>
    previewMessages.some(
      (message) =>
        message?.type === "ghl-rw-preview-update" &&
        message.payload.widget_settings.custom_css === textarea.value,
    ),
  );
  assert.equal($("iframe.preview"), previewFrame, "drafts should not replace the preview iframe");
  assert.equal(ghl.sent.length, 2, "drafts should update the GHL component");
  assert.ok(
    ghl.sent[1].js.includes("Alice"),
    "the GHL draft should include cached reviews for immediate rendering",
  );
  assert.equal(settingsRequests.length, 0, "previewing drafts should not save them");

  $(".sp-save").click();
  await waitFor(() => settingsRequests.length === 1);
  assert.equal(ghl.sent.length, 3, "saving should replace the temporary draft once");
  assert.equal(settingsRequests[0].body.custom_css, textarea.value);
});

await test("failed widget settings save shows an error toast", async () => {
  const { app, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  app.querySelectorAll(".sp-tab")[1].click();

  const textarea = $(".sp-textarea");
  textarea.value = ".ghl-rw-card {\n  color: red;\n}";
  textarea.dispatchEvent(new bdom.window.Event("input", { bubbles: true }));
  forced = {
    status: 400,
    body: { custom_css: ["Invalid widget CSS."] },
  };
  $(".sp-save").click();

  await waitFor(() => settingsRequests.length === 1);
  assert.equal($(".sp-toast").textContent, "custom css: Invalid widget CSS.");
  assert.ok($(".sp-toast").classList.contains("is-error"));
  assert.equal($(".sp-toast").getAttribute("role"), "alert");
});

await test("Unlink clears the GHL widget and reconnect creates a fresh element", async () => {
  const { ghl, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  const previousElementId = ghl.sent[0].elementStore.element_id;

  $(".unlink-btn").click();
  assert.deepEqual(ghl.sent[1], { html: "", js: "", elementStore: {} });
  assert.equal($("iframe.preview"), null);

  await submit(LOCATION, SETTING);
  assert.equal(ghl.sent.length, 3);
  assert.notEqual(ghl.sent[2].elementStore.element_id, previousElementId);
});

for (const [code, status, pattern] of [
  ["invalid_location", 404, /Location ID was not found/],
  ["invalid_widget_settings", 404, /does not belong to this Location ID/],
  ["place_not_connected", 404, /No Google place is connected/],
]) {
  await test(`API code ${code} -> friendly message, nothing sent`, async () => {
    const { ghl, $, submit } = await mount(null);
    forced = { status, body: { error: "internal wording", code } };
    await submit(LOCATION, SETTING);
    assert.match($(".status").textContent, pattern);
    assert.doesNotMatch($(".status").textContent, /internal wording/);
    assert.equal(ghl.sent.length, 0);
  });
}

await test("non-JSON 500 (HTML error page) -> generic server message", async () => {
  const { ghl, $, submit } = await mount(null);
  forced = { status: 500, raw: "<html>Server Error (500)</html>" };
  await submit(LOCATION, SETTING);
  assert.equal($(".status").textContent, "The server returned an error. Try again in a moment.");
  assert.equal(ghl.sent.length, 0);
});

await test("a failed re-apply leaves the unlinked GHL canvas blank", async () => {
  const { ghl, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  $(".unlink-btn").click();
  assert.equal(ghl.sent.length, 2);
  const blankWidget = ghl.sent[1];
  forced = { status: 404, body: { code: "invalid_location" } };
  await submit("someone_else", SETTING);
  assert.match($(".status").textContent, /Location ID was not found/);
  assert.equal(ghl.sent.length, 2);
  assert.equal(ghl.sent[1], blankWidget);
});

await test("published widget and local preview omit automatic polling", async () => {
  const { ghl, $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  assert.doesNotMatch(ghl.sent[0].js, /poll_ms|ghlRwSetupPolling/);
  const iframe = $("iframe.preview");
  assert.doesNotMatch(iframe.srcdoc, /poll_ms|ghlRwSetupPolling/);
  assert.equal(
    $(".live-note").textContent,
    "Draft changes appear here immediately. Save them to apply.",
  );
});

await test("Refresh preview rebuilds the iframe on demand", async () => {
  const { $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  const before = $("iframe.preview");
  $(".refresh-btn").click();
  assert.notEqual($("iframe.preview"), before, "a fresh iframe should replace the old one");
});

await test("settings summary is populated from the fetched data", async () => {
  const { $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  const rows = {};
  $(".summary").querySelectorAll(".summary-row").forEach((row) => {
    rows[row.querySelector("dt").textContent] = row.querySelector("dd").textContent;
  });
  assert.equal(rows["Place"], "Acme Dental");
  assert.equal(rows["Rating"], "4.7 ★ (120 reviews)");
  assert.equal(rows["Display type"], "List");
  assert.equal(rows["Minimum rating shown"], "4★ and up");
  assert.equal(rows["Max reviews"], "2");
  assert.equal(rows["Review text"], "Text reviews only");
  assert.equal($(".swatches").children.length, 4);
});

await test("a failed apply does not touch an existing settings summary", async () => {
  const { $, submit } = await mount(null);
  await submit(LOCATION, SETTING);
  $(".unlink-btn").click();
  const before = $(".summary-box").innerHTML;
  forced = { status: 404, body: { code: "invalid_location" } };
  await submit("someone_else", SETTING);
  assert.equal($(".summary-box").innerHTML, before);
});

await test("reopening a saved element prefills the form and re-applies it", async () => {
  const saved = { location_id: LOCATION, widget_setting_id: SETTING, element_id: "ghl-rw-kept" };
  const { ghl, $ } = await mount(saved);
  assert.equal($("#location_id").value, LOCATION);
  assert.equal($("#widget_setting_id").value, SETTING);
  assert.equal(ghl.sent.length, 1);
  assert.equal(ghl.sent[0].elementStore.element_id, "ghl-rw-kept");
  assert.equal($(".connected-box").hidden, false);
});

await vite.close();
server.close();
console.log(failed ? `\n${failed} test(s) failed` : "\nall tests passed");
process.exit(failed ? 1 : 0);
