function ghlRwRenderRatingBadge($, reviews, place, settings) {
  var positions = ["bottom-left", "bottom-right", "top-left", "top-right"];

  var position = settings.floating_position || "bottom-right";

  if (positions.indexOf(position) === -1) {
    position = "bottom-right";
  }

  var average = Number(place && place.rating) || 0;

  var count =
    place && place.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  var $floating = $("<div>", {
    class: "ghl-rw-floating ghl-rw-floating--" + position,
  });

  var $badge = ghlRwEl($, "button", "ghl-rw-badge ghl-rw-badge--" + position);

  $badge.attr({
    type: "button",
    "aria-expanded": "false",
    "aria-label": "Open reviews",
  });

  $badge
    .append(ghlRwRenderStars($, 5, true))
    .append(ghlRwEl($, "span", "ghl-rw-badge-average").text(ghlRwFormatRating(average)))
    .append(ghlRwEl($, "span", "ghl-rw-divider"))
    .append(
      ghlRwEl($, "span", "ghl-rw-badge-count").text(
        count + (count === 1 ? " review" : " reviews"),
      ),
    );

  ghlRwCreatePanel(
    $,
    reviews,
    settings,
    position,
    $floating,
    $badge,
    null,
    place,
  );function ghlRwRenderRatingBadge($, reviews, place, settings) {
  var positions = ["bottom-left", "bottom-right", "top-left", "top-right"];

  var position = settings.floating_position || "bottom-right";

  if (positions.indexOf(position) === -1) {
    position = "bottom-right";
  }

  var average = Number(place && place.rating) || 0;

  var count =
    place && place.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  var $floating = $("<div>", {
    class: "ghl-rw-floating ghl-rw-floating--" + position,
  });

  var $badge = ghlRwEl($, "button", "ghl-rw-badge ghl-rw-badge--" + position);

  $badge.attr({
    type: "button",
    "aria-expanded": "false",
    "aria-label": "Open reviews",
  });

  $badge
    .append(ghlRwRenderStars($, 5, true))
    .append(ghlRwEl($, "span", "ghl-rw-badge-average").text(ghlRwFormatRating(average)))
    .append(ghlRwEl($, "span", "ghl-rw-divider"))
    .append(
      ghlRwEl($, "span", "ghl-rw-badge-count").text(
        count + (count === 1 ? " review" : " reviews"),
      ),
    );

  ghlRwCreateFloatingPanel($, reviews, settings, position, $floating, $badge, null, place);

  $floating.append($badge);

  return ghlRwRenderContent($, $floating, settings);
}


  $floating.append($badge);

  return ghlRwRenderContent($, $floating, settings);
}
