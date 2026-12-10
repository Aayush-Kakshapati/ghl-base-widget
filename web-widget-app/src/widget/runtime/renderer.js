var GHL_RW_LAYOUTS = {
  list: ghlRwRenderList,
  grid: ghlRwRenderGrid,
  carousel: ghlRwRenderCarousel,
  floating: ghlRwRenderFloating,
  summary: ghlRwRenderSummary,
  rating: ghlRwRenderRating,
};

function ghlRwResolveLayout(settings) {
  var displayType = settings.display_type || "carousel";

  if (displayType === "floating") {
    switch (settings.floating_type || "floating") {
      case "card":
        return ghlRwRenderCard;

      case "rating_badge":
        return ghlRwRenderRatingBadge;

      case "floating":
      default:
        return ghlRwRenderFloating;
    }
  }

  // Backward compatibility
  if (displayType === "card") {
    return ghlRwRenderCard;
  }
  
  if (displayType === "rating_badge") {
    return ghlRwRenderRatingBadge;
  }

  return GHL_RW_LAYOUTS[displayType] || ghlRwRenderList;
}

/*
 * The widget stylesheet has rules such as ".ghl-rw-root .ghl-rw-header" and
 * '.ghl-rw-root[data-heading-align="left"] .ghl-rw-header' that are more
 * specific than the plain ".ghl-rw-header" a customer writes, so their CSS
 * would be saved but ignored. The API only accepts widget class selectors, so
 * repeating each class in a selector safely raises its specificity (to 0,3,0
 * per class) and, being later in the cascade, the customer's rule wins.
 * Only a class that is followed by "{" before any ";" or "}" is a selector.
 */
function ghlRwBoostCustomCss(css) {
  return String(css).replace(
    /\.(ghl-rw-[A-Za-z0-9_-]+)(?=[^{};]*\{)/g,
    ".$1.$1.$1",
  );
}

function ghlRwMeasureScrollLimit(wrapper) {
  var text = wrapper.querySelector(".ghl-rw-text");
  var textNode = text && text.firstChild;
  var limit = Number(wrapper.getAttribute("data-scroll-limit"));

  if (!textNode || textNode.nodeType !== 3 || !limit) {
    return;
  }

  var range = document.createRange();
  range.setStart(textNode, 0);
  range.setEnd(textNode, Math.min(limit, textNode.length));
  if (typeof range.getClientRects !== "function") {
    return;
  }

  var rects = range.getClientRects();
  if (!rects.length) {
    return;
  }

  var wrapperTop = wrapper.getBoundingClientRect().top;
  var limitHeight = rects[rects.length - 1].bottom - wrapperTop;
  if (limitHeight > 0) {
    wrapper.style.maxHeight = Math.ceil(limitHeight) + "px";
  }
}

function ghlRwDestroyPanels($, $root) {
  var wasOpen = false;

  $root.find(".ghl-rw-static, .ghl-rw-floating").each(function () {
    var $mount = $(this);
    var panel = $mount.data("ghlRwPanel");

    if (!panel) return;

    wasOpen = wasOpen || panel.isOpen();
    panel.destroy();
    $mount.removeData("ghlRwPanel");
  });

  return wasOpen;
}

function ghlRwRestoreOpenPanel($, $root, wasOpen) {
  if (!wasOpen) return;

  $root.find(".ghl-rw-static, .ghl-rw-floating").each(function () {
    var panel = $(this).data("ghlRwPanel");

    if (!panel) return;

    panel.open();
    return false;
  });
}

function ghlRwRender($, $root, payload) {
  var settings = payload.widget_settings || {};

  var type = settings.display_type || "carousel";

  var layout = ghlRwResolveLayout(settings);

  /* Unknown layout -> list fallback. */
  if (!layout) {
    if (window.console) {
      console.warn(
        "[reviews-widget] display_type '" +
          type +
          "' is not available, showing list.",
      );
    }

    layout = GHL_RW_LAYOUTS.list;
  }

  var reviews = ghlRwSelectReviews($, payload.reviews, settings);

  ghlRwApplyTheme($, $root, settings);

  var panelWasOpen = ghlRwDestroyPanels($, $root);

  $root.find(".ghl-rw-review-text-wrap").each(function () {
    var destroy = $(this).data("ghlRwDestroy");
    if (destroy) {
      destroy();
    }
  });

  $root.attr("data-display-type", type).empty();

  /*
   * Custom CSS from the admin. It is set via .text() (never parsed as HTML)
   * and sits inside the root, after the widget stylesheet, so it overrides
   * the defaults just like the admin's live preview.
   */
  if (settings.custom_css) {
    $root.append(
      $(document.createElement("style")).text(
        ghlRwBoostCustomCss(settings.custom_css),
      ),
    );
  }

  /* Header. */
  if (
    settings.enable_header !== false &&
    (layout == GHL_RW_LAYOUTS.list ||
      layout == GHL_RW_LAYOUTS.grid ||
      layout == GHL_RW_LAYOUTS.carousel)
  ) {
    $root.append(ghlRwRenderHeader($, payload.place, reviews, settings));
  }
  /* Empty state. */
  if (!reviews.length) {
    $root.append(ghlRwCreateStatus($, "No reviews to show yet.", "empty"));

    return;
  }

  /* Layout. */
  $root.append(layout($, reviews, payload.place, settings));

  /*
   * Some content calculations require
   * the elements to already be attached.
   */
  $root
    .find(".ghl-rw-content-wrap, .ghl-rw-review-text-wrap")
    .each(function () {
      var $element = $(this);
      var afterAttach = $element.data("ghlRwAfterAttach");

      if (afterAttach) {
        afterAttach();
      }

      if ($element.attr("data-scroll-limit")) {
        var wrapper = this;
        var text = wrapper.querySelector(".ghl-rw-text");
        var observer = null;
        var onResize = function () {
          ghlRwMeasureScrollLimit(wrapper);
        };

        onResize();
        if (window.ResizeObserver && text) {
          observer = new window.ResizeObserver(onResize);
          observer.observe(text);
          $element.data("ghlRwDestroy", function () {
            observer.disconnect();
          });
        } else {
          window.addEventListener("resize", onResize);
          $element.data("ghlRwDestroy", function () {
            window.removeEventListener("resize", onResize);
          });
        }
      }
    });

  ghlRwRestoreOpenPanel($, $root, panelWasOpen);
}
