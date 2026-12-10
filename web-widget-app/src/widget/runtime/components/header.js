function ghlRwRenderHeader($, place, reviews, settings) {
  var average = Number(place && place.rating) || 0;
  var alignment = settings.heading_alignment || "center";

  var count =
    place && ghlRwHas(place.rating_count)
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  var $header = ghlRwEl($, "div", "ghl-rw-header ghl-rw-header--" + alignment);
  var $content = ghlRwEl(
    $,
    "div",
    "ghl-rw-content" + (alignment == "right" ? " items-end" : ""),
  );
  var $place = ghlRwEl($, "h2", "ghl-rw-place").text(
    (place && place.title) || "Reviews",
  );

  $place.css({ margin: 0 });

  var $thumbnail = null;
  if (settings.enable_thumbnail !== false && place && place.thumbnailUrl) {
    $thumbnail = ghlRwEl($, "img", "ghl-rw-thumbnail").attr({
      src: place.thumbnailUrl,
      alt: place.title || "Place",
    });
  }

  var $meta = ghlRwEl($, "div", "ghl-rw-meta");

  var $rating = ghlRwEl($, "span", "ghl-rw-meta-item");

  $rating
    .append(ghlRwEl($, "span", "ghl-rw-header-text font-semibold").text(ghlRwFormatRating(average)))
    .append(ghlRwRenderStars($, average));

  var $reviewCount = ghlRwEl($, "span", "ghl-rw-meta-item");

  $reviewCount
    .append(ghlRwEl($, "span", "ghl-rw-count font-medium").text(String(count)))
    .append(
      ghlRwEl($, "span", "ghl-rw-meta-label text-sm text-gray-500").text(
        "Reviews",
      ),
    );

  $meta
    .append($rating)
    .append(ghlRwEl($, "span", "ghl-rw-divider"))
    .append($reviewCount);

  $content.append($place).append($meta);

  if (alignment == "right") {
    $header.append($content);
    if ($thumbnail) {
      $header.append($thumbnail);
    }
  } else {
    if ($thumbnail) {
      $header.append($thumbnail);
    }
    $header.append($content);
  }

  return $header;
}
