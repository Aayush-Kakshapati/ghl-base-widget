function ghlRwRenderSummary($, reviews, place, settings) {
  reviews = reviews || [];
  place = place || {};
  settings = settings || {};

  var average = Number(place.rating) || 0;

  var count =
    place.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  var title = place.title || "Reviews";

  var showThumbnail = settings.enable_thumbnail !== false && place.thumbnailUrl;

  var $static = $("<div>", {
    class: "ghl-rw-static",
  });

  var $summary = ghlRwEl($, "button", "ghl-rw-summary");

  $summary.attr({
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

  $info.append($title).append($rating).append($reviewCount);

  $heading.append($info);

  $row.append($heading);

  $summary.append($row);

  $static.append($summary);

  // Same as PanelWidget's static wrapper: keep clicks from bubbling out.
  $static.on("click", function (event) {
    event.stopPropagation();
  });

  // Slide-in is the default panel for the summary.
  ghlRwCreateSlideInPanel($, reviews, settings, $static, $summary, null, place);

  return ghlRwRenderContent($, $static, settings);
}
