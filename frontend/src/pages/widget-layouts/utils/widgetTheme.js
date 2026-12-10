//The preview and the published widget now
// run the same rules: settings -> CSS variables on .ghl-rw-root, which
// widget.css reads. Keep this file in sync with those runtime files.

import { FONT_FAMILIES, CARD_SHADOWS, AVATAR_RADIUS } from "./styleUtils";

const ALIGNMENTS = { left: 1, center: 1, right: 1 };

export const has = (value) =>
  value !== undefined && value !== null && value !== "";

export const formatRating = (value) => {
  const formatted = (Number(value) || 0).toFixed(1);
  return formatted.endsWith(".0") ? formatted.slice(0, -2) : formatted;
};

export const px = (value) =>
  /^\d+(\.\d+)?$/.test(String(value)) ? `${value}px` : value;

const num = (value) =>
  has(value) && Number.isFinite(Number(value)) ? Number(value) : null;

const margin = (value) => {
  const n = num(value);
  return n === null ? null : Math.min(Math.max(Math.round(n), 0), 100);
};

// Only real CSS weights (100-900); legacy strings such as "Normal" are dropped.
const weight = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 100 && n <= 900
    ? String(Math.round(n))
    : null;
};

/** CSS variables for the root element. Unset settings are omitted so the
 *  defaults in widget.css apply. */
export function getWidgetThemeVars(settings = {}) {
  const starSize = num(settings.star_size);
  const starGap = num(settings.star_spacing);
  const avatarSize = num(settings.avatar_size);
  const headingSize = num(settings.heading_font_size);
  const headingAlign = settings.heading_alignment;
  const thumbnailRadius = num(settings.thumbnail_radius);
  const thumbnailSize = num(settings.thumbnail_size);
  const borderWidth = num(settings.card_border_width);
  const marginTop = margin(settings.margin_top);
  const marginBottom = margin(settings.margin_bottom);
  const marginRight = margin(settings.margin_right);
  const marginLeft = margin(settings.margin_left);
  const shadow = CARD_SHADOWS[settings.card_shadow];

  const vars = {
    "--ghl-rw-bg": settings.background_color,
    "--ghl-rw-text": settings.text_color,
    "--ghl-rw-star": settings.star_color,
    "--ghl-rw-star-empty": settings.star_empty_color,
    "--ghl-rw-border": settings.border_color,
    "--ghl-rw-link": settings.link_color,
    "--ghl-rw-heading-color": settings.heading_color || settings.text_color,

    "--ghl-rw-padding": has(settings.card_padding)
      ? px(settings.card_padding)
      : null,
    "--ghl-rw-card-spacing": has(settings.card_spacing)
      ? px(settings.card_spacing)
      : null,
    "--ghl-rw-radius": has(settings.card_border_radius)
      ? px(settings.card_border_radius)
      : null,
    "--ghl-rw-border-width": borderWidth !== null ? `${borderWidth}px` : null,
    "--ghl-rw-margin-top": marginTop !== null ? `${marginTop}px` : null,
    "--ghl-rw-margin-bottom":
      marginBottom !== null ? `${marginBottom}px` : null,
    "--ghl-rw-margin-right": marginRight !== null ? `${marginRight}px` : null,
    "--ghl-rw-margin-left": marginLeft !== null ? `${marginLeft}px` : null,
    "--ghl-rw-gap": has(settings.card_spacing)
      ? px(settings.card_spacing)
      : null,
    "--ghl-rw-items-per-row": settings.items_per_row,

    // "none" on review cards, but overlays keep their own default shadow
    // unless a real one was picked.
    "--ghl-rw-shadow": shadow || null,
    "--ghl-rw-shadow-overlay": shadow && shadow !== "none" ? shadow : null,

    "--ghl-rw-font-size": has(settings.font_size)
      ? px(settings.font_size)
      : null,
    "--ghl-rw-font-family": FONT_FAMILIES[settings.font_family] || null,
    "--ghl-rw-font-weight": weight(settings.font_weight),
    "--ghl-rw-name-weight": weight(settings.reviewer_name_weight),
    "--ghl-rw-heading-size": headingSize !== null ? `${headingSize}px` : null,
    "--ghl-rw-heading-weight": weight(settings.heading_font_weight),
    "--ghl-rw-heading-alignment": headingAlign !== null ? headingAlign : "left",
    "--ghl-rw-thumbnail-radius":
      thumbnailRadius !== null ? `${thumbnailRadius}px` : "6px",

    "--ghl-rw-thumbnail-size":
      thumbnailSize !== null ? `${thumbnailSize}px` : "60px",

    "--ghl-rw-star-size": starSize !== null ? `${starSize}px` : null,
    "--ghl-rw-star-gap": starGap !== null ? `${starGap}px` : null,

    "--ghl-rw-avatar-size": avatarSize !== null ? `${avatarSize}px` : null,
    "--ghl-rw-avatar-radius": AVATAR_RADIUS[settings.avatar_shape] || null,
  };

  const out = {};
  Object.entries(vars).forEach(([name, value]) => {
    if (has(value)) out[name] = String(value);
  });
  return out;
}

export const getHeadingAlign = (settings = {}) =>
  ALIGNMENTS[settings.heading_alignment]
    ? settings.heading_alignment
    : "center";

/** Same filtering as runtime/filters.js. */
export function selectReviews(reviews, settings = {}) {
  const minRating = Number(settings.min_rating) || 0;

  const list = (reviews || []).filter((review) => {
    if (review?.show_review === false) return false;

    const rating = Number(review?.rating) || 0;
    const hasText = String(review?.review ?? "").trim().length > 0;
    return rating >= minRating && (!settings.show_reviews_with_text || hasText);
  });

  return settings.max_reviews > 0 ? list.slice(0, settings.max_reviews) : list;
}

/** The widget stylesheet has selectors like ".ghl-rw-root .ghl-rw-header" that
 *  beat a customer's ".ghl-rw-header", so the runtime repeats each widget class
 *  three times (specificity 0,3,0 per class). Do the same in the preview. */
export const boostCustomCss = (css) =>
  String(css).replace(/\.(ghl-rw-[A-Za-z0-9_-]+)(?=[^{};]*\{)/g, ".$1.$1.$1");
