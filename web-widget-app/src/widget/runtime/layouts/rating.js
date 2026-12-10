function ghlRwRenderRating($, reviews, place, settings) {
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

  var $rating = ghlRwEl($, "div", "ghl-rw-rating-static");

  // Rating Column
  var $ratingColumn = ghlRwEl($, "div", "ghl-rw-rating-column");

  $ratingColumn.append(
    ghlRwEl($, "span", "ghl-rw-heading").text("Ratings (" + average + ")"),
  );

  $ratingColumn.append(ghlRwRenderStars($, average));

  // Divider
  var $divider = ghlRwEl($, "span", "ghl-rw-divider");

  // Review Column
  var $reviewColumn = ghlRwEl($, "div", "ghl-rw-review-column");

  $reviewColumn.append(ghlRwEl($, "span", "ghl-rw-heading").text("Reviews"));

  $reviewColumn.append(ghlRwEl($, "span", "ghl-rw-rating-count").text(count));

  $rating.append($ratingColumn).append($divider).append($reviewColumn);

  return ghlRwRenderContent($, $rating, settings);
}
