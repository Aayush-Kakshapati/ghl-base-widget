/* `single` renders one filled star (used by the floating trigger and the
 * rating badge, same as StarRating's `single` prop in the admin). */
function ghlRwRenderStars($, rating, single) {
  var value = single
    ? 1
    : Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));

  var $stars = ghlRwEl($, "span", "ghl-rw-stars" + (single ? " is-single" : "")).attr({
    role: "img",
    "aria-label": single ? "Star rating" : value + " out of 5 stars",
  });

  for (var i = 1; i <= (single ? 1 : 5); i++) {
    var isFilled = i <= value;
    var $star = ghlRwEl(
      $,
      "span",
      isFilled ? "ghl-rw-star is-on" : "ghl-rw-star",
    );
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");

    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", isFilled ? "currentColor" : "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    path.setAttribute(
      "d",
      "M11.525 2.295a.53.53 0 0 1 .95 0l2.462 4.996 5.514.8a.53.53 0 0 1 .294.904l-3.988 3.887.941 5.492a.53.53 0 0 1-.77.56L12 16.34l-4.928 2.594a.53.53 0 0 1-.77-.56l.941-5.492-3.988-3.887a.53.53 0 0 1 .294-.904l5.514-.8z",
    );
    svg.appendChild(path);
    $star.append(svg);
    $stars.append($star);
  }

  return $stars;
}
