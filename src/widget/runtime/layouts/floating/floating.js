function ghlRwRenderFloating($, reviews, place, settings) {
  var positions = ["bottom-right", "bottom-left", "top-right", "top-left"];

  var position = settings.floating_position || "bottom-right";

  if (positions.indexOf(position) === -1) {
    position = "bottom-right";
  }

  var $floating = $("<div>", {
    class: "ghl-rw-floating ghl-rw-floating--" + position,
  });

  var average = Number(place && place.rating) || 0;

  var count =
    place && place.rating_count != null ? place.rating_count : reviews.length;

  var title = (place && place.title) || "Reviews";

  /* Create the floating trigger */
  var $trigger = $("<button>", {
    type: "button",
    class: "ghl-rw-floating-trigger",
    "aria-label": "Open reviews",
    "aria-expanded": "false",
  });

  var $icon = $("<span>", {
    class: "ghl-rw-floating-icon",
  });

  var $content = $("<span>", {
    class: "ghl-rw-floating-content",
  });

  var $title = $("<span>", {
    class: "ghl-rw-floating-title",
    text: title,
  });

  var $summary = $("<span>", {
    class: "ghl-rw-floating-summary",
  });

  /* Create the close icon */
  function closeIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");

    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");

    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    path.setAttribute("d", "M18 6 6 18M6 6l12 12");

    svg.appendChild(path);

    return svg;
  }

  /* Update the trigger content */
  function updateTrigger(open) {
    $icon.empty();

    if (open) {
      $icon.addClass("is-close");
      $icon.append(closeIcon());
    } else {
      $icon.removeClass("is-close");
      $icon.append(ghlRwRenderStars($, 5, true));
    }
  }

  $summary.text(
    ghlRwFormatRating(average) +
      " · " +
      count +
      " " +
      (Number(count) === 1 ? "review" : "reviews"),
  );

  $content.append($title).append($summary);

  $trigger.append($icon).append($content);

  // Pop-up or slide-in, chosen by settings.panel_type.
  // The panel calls updateTrigger once on creation and on every open/close.
  ghlRwCreatePanel(
    $,
    reviews,
    settings,
    position,
    $floating,
    $trigger,
    updateTrigger,
    place,
  );

  $floating.append($trigger);

  return ghlRwRenderContent($, $floating, settings);
}
