function ghlRwRenderCard($, reviews, place, settings) {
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

  var title = (place && place.title) || "Reviews";

  var showThumbnail =
    settings.enable_thumbnail !== false && place && place.thumbnailUrl;

  var $floating = $("<div>", {
    class: "ghl-rw-floating ghl-rw-floating--" + position,
  });

  var $card = ghlRwEl(
    $,
    "button",
    "ghl-rw-card-widget ghl-rw-card-widget--" + position,
  );

  $card.attr({
    type: "button",
    "aria-expanded": "false",
    "aria-label": "Open reviews",
  });

  var $row = $("<div>", {
    class: "ghl-rw-cardwimg",
  });

  // Thumbnail
  if (showThumbnail) {
    var $thumbnail = ghlRwEl($, "img", "ghl-rw-thumbnail").attr({
      src: place.thumbnailUrl,
      alt: place.title || "Place",
    });

    $row.append($thumbnail);
  }

  // Heading
  var $heading = ghlRwEl($, "div", "ghl-rw-card-widget-heading");

  // Info
  var $info = ghlRwEl($, "div", "ghl-rw-card-widget-info");

  // Title
  var $title = ghlRwEl($, "div", "ghl-rw-place ghl-rw-card-widget-title").text(
    title,
  );

  // Rating
  var $rating = ghlRwEl($, "div", "ghl-rw-card-widget-rating");

  $rating
    .append(ghlRwRenderStars($, average))
    .append(
      ghlRwEl($, "span", "ghl-rw-card-widget-average").text(ghlRwFormatRating(average)),
    );

  // Review count
  var $reviewCount = ghlRwEl($, "span", "ghl-rw-card-widget-count").text(
    count + (count === 1 ? " review" : " reviews"),
  );

  // Match React hierarchy
  $info.append($title).append($rating).append($reviewCount);

  $heading.append($info);

  $row.append($heading);

  $card.append($row);

  // Reviews panel
  ghlRwCreatePanel(
    $,
    reviews,
    settings,
    position,
    $floating,
    $card,
    null,
    place,
  );

  $floating.append($card);

  return ghlRwRenderContent($, $floating, settings);
}
