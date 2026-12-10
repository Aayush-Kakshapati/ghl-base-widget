function ghlRwRenderReviewText($, text, settings) {
  var mode = settings.review_text_display || "scroll";

  var limit = Math.max(1, Number(settings.review_text_limit) || 75);

  var hasMore = text.length > limit;

  var shortText = text.slice(0, limit) + "...";

  var $paragraph = ghlRwEl(
    $,
    "p",
    "ghl-rw-text" + (mode === "scroll" ? " is-scroll" : ""),
  ).text(text);

  // Truncate mode.

  if (mode === "truncate" && hasMore) {
    return $paragraph.text(shortText);
  }

  if (mode === "scroll" && hasMore) {
    var $scrollWrap = ghlRwEl(
      $,
      "div",
      "ghl-rw-review-text-wrap is-scroll-limited" +
        (settings.fixed_item_height ? " is-fixed-height" : ""),
    )
      .attr("data-scroll-limit", limit)
      .append($paragraph);

    return $scrollWrap;
  }

  //Normal text or text that doesn't exceed

  if (mode !== "read-more" || !hasMore) {
    return $paragraph.text(text);
  }

  // Read More mode.

  var expanded = false;
  var animationDuration = 320;
  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  var $wrap = ghlRwEl(
    $,
    "div",
    "ghl-rw-review-text-wrap has-read-more min-w-0" +
      (settings.fixed_item_height ? " is-fixed-height" : ""),
  );

  var $content = ghlRwEl($, "div", "ghl-rw-review-text-content");

  var $button = ghlRwEl($, "button", "ghl-rw-readmore")
    .attr("type", "button")
    .attr("aria-expanded", "false")
    .text("Read More");

  // Review text remains separate from the button.
  $paragraph.text(shortText);

  $content.append($paragraph);

  // Separate Read More button.
  $button.on("click", function () {
    var $card = $wrap.closest(".ghl-rw-card");

    if ($card.length) {
      $card.stop(true, false);
    }

    var startHeight = $card.length ? $card.outerHeight() : null;

    if ($card.length) {
      $card.addClass("is-read-more-animating").css({
        height: startHeight + "px",
        overflow: "hidden",
      });
    }

    expanded = !expanded;
    $paragraph.text(expanded ? text : shortText);

    $button
      .text(expanded ? "Read Less" : "Read More")
      .attr("aria-expanded", String(expanded));

    $wrap.toggleClass("is-expanded", expanded);
    $card.toggleClass("is-read-more-expanded", expanded);
    var $carousel = $card.closest(".ghl-rw-carousel");
    if ($carousel.length) {
      $carousel.toggleClass(
        "has-expanded-review",
        $carousel.find(".ghl-rw-card.is-read-more-expanded").length > 0,
      );
    }
    $content.toggleClass("custom-scrollbar", expanded);

    if (!$card.length) {
      return;
    }

    $card.css({
      height: "",
      overflow: "",
    });
    var targetHeight = $card.outerHeight();

    function finishAnimation() {
      $card.removeClass("is-read-more-animating").css({
        height: "",
        overflow: "",
      });
    }

    if (prefersReducedMotion && prefersReducedMotion.matches) {
      finishAnimation();
      return;
    }

    $card.css({
      height: startHeight + "px",
      overflow: "hidden",
    });
    $card.animate(
      { height: targetHeight },
      animationDuration,
      "swing",
      finishAnimation,
    );
  });

  $wrap.append($content);

  $wrap.data("readMoreButton", $button);

  return $wrap;
}
