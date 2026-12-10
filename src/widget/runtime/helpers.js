function ghlRwEl($, tag, className) {
  return $(document.createElement(tag)).addClass(className || "");
}

function ghlRwHas(value) {
  return value !== undefined && value !== null && value !== "";
}

function ghlRwFormatRating(value) {
  var formatted = (Number(value) || 0).toFixed(1);
  return formatted.slice(-2) === ".0" ? formatted.slice(0, -2) : formatted;
}

function ghlRwPx(value) {
  return /^\d+(\.\d+)?$/.test(String(value)) ? value + "px" : value;
}

/* Only allow http(s) URLs.

 * Review thumbnails and external links are third-party data,
 * so javascript:, data:, etc. are rejected.
 */
function ghlRwSafeUrl(url) {
  return /^https?:\/\//i.test(url || "") ? url : "";
}

function ghlRwCreateStatus($, text, kind) {
  return ghlRwEl($, "div", "ghl-rw-status ghl-rw-status-" + kind).text(text);
}

function ghlRwShowStatus($, $root, text, kind) {
  $root.empty().append(ghlRwCreateStatus($, text, kind));
}
