// Shared helpers that turn the component-style settings (stars, typography,
// header, card, badge) into inline CSS. Every helper falls back to the
// previous hard-coded look, so settings saved before these fields existed
// render exactly as they used to.

export const FONT_FAMILIES = {
  inherit: "inherit",
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', Times, serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
  rounded: "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Quicksand', system-ui, sans-serif",
};

export const CARD_SHADOWS = {
  none: "none",
  sm: "0 1px 2px rgba(15, 23, 42, 0.08)",
  md: "0 4px 12px rgba(15, 23, 42, 0.12)",
  lg: "0 12px 28px rgba(15, 23, 42, 0.18)",
};

export const AVATAR_RADIUS = {
  circle: "9999px",
  rounded: "8px",
  square: "0px",
};

export const getFontFamily = (settings) =>
  FONT_FAMILIES[settings?.font_family] || FONT_FAMILIES.inherit;

export const getStarSize = (settings, offset = 0) =>
  (Number(settings?.star_size) || 14) + offset;

export const getStarGap = (settings) => settings?.star_spacing ?? 2;

export const getStarEmptyColor = (settings) =>
  settings?.star_empty_color || "#D1D5DB";

export const getHeadingColor = (settings) =>
  settings?.heading_color || settings?.text_color || "#111827";

export const getLinkColor = (settings) => settings?.link_color || "#7B8270";

export const getCardShadow = (settings) =>
  CARD_SHADOWS[settings?.card_shadow] || CARD_SHADOWS.none;

export const getAvatarStyle = (settings) => {
  const size = Number(settings?.avatar_size) || 32;
  return {
    width: size,
    height: size,
    borderRadius: AVATAR_RADIUS[settings?.avatar_shape] || AVATAR_RADIUS.circle,
  };
};
