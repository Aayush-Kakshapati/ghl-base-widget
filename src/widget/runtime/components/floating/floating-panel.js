function ghlRwCreateFloatingPanel(
  $,
  reviews,
  settings,
  position,
  $floating,
  $trigger,
  onStateChange,
) {
  reviews = reviews || [];
  settings = settings || {};
  position = position || "bottom-right";

  var isOpen = false;
  var resizeHandler = null;
  var resizeObserver = null;

  var $panel = $("<div>", {
    class: "ghl-rw-floating-panel",
    "aria-hidden": "true",
  });

  reviews.forEach(function (review) {
    var $item = $("<div>", {
      class: "ghl-rw-floating-item",
    });

    $item.append(ghlRwRenderReviewCard($, review, settings));

    $panel.append($item);
  });

  function updateHeight() {
    var trigger = $trigger[0];
    var panel = $panel[0];

    if (!trigger || !panel) return;

    var stage =
      trigger.closest(".ghl-rw-preview-stage") ||
      trigger.closest(".ghl-rw-react-preview");

    if (!stage) {
      panel.style.maxHeight = "60vh";
      return;
    }

    var stageRect = stage.getBoundingClientRect();
    var triggerRect = trigger.getBoundingClientRect();

    // Top positions open the panel below the trigger, bottom ones above it.
    var opensDown = position.indexOf("top-") === 0;

    var space = opensDown
      ? stageRect.bottom - triggerRect.bottom
      : triggerRect.top - stageRect.top;

    // Rects are scaled when the preview is shrunk; maxHeight is not.
    var scale = stage.offsetHeight ? stageRect.height / stage.offsetHeight : 1;

    panel.style.maxHeight = Math.max(100, space / scale - 35) + "px";
  }

  function startHeightTracking() {
    updateHeight();

    resizeHandler = updateHeight;
    window.addEventListener("resize", resizeHandler);

    if (typeof ResizeObserver !== "undefined" && $trigger[0]) {
      resizeObserver = new ResizeObserver(updateHeight);
      resizeObserver.observe($trigger[0]);
    }
  }

  function stopHeightTracking() {
    if (resizeHandler) {
      window.removeEventListener("resize", resizeHandler);
      resizeHandler = null;
    }

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
  }

  function handleOutsideClick(event) {
    if (!isOpen) return;

    var target = event.target;

    if (!(target instanceof Element)) return;

    if ($panel[0].contains(target)) return;
    if ($trigger[0].contains(target)) return;

    closePanel();
  }

  function handleEscape(event) {
    if (isOpen && event.key === "Escape") {
      closePanel();
    }
  }

  function addDocumentListeners() {
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
  }

  function removeDocumentListeners() {
    document.removeEventListener("pointerdown", handleOutsideClick);
    document.removeEventListener("keydown", handleEscape);
  }

  function updateState() {
    $trigger.attr("aria-expanded", isOpen ? "true" : "false");
    $trigger.attr("aria-label", isOpen ? "Close reviews" : "Open reviews");

    if (typeof onStateChange === "function") {
      onStateChange(isOpen);
    }
  }

  function openPanel() {
    if (isOpen) return;

    isOpen = true;

    addDocumentListeners();
    startHeightTracking();

    $panel.addClass("is-open").attr("aria-hidden", "false");
    $panel.stop(true, true).fadeIn(150);

    updateState();
  }

  function closePanel() {
    if (!isOpen) return;

    isOpen = false;

    removeDocumentListeners();
    stopHeightTracking();

    $panel.removeClass("is-open").attr("aria-hidden", "true");
    $panel.stop(true, true).fadeOut(150);

    updateState();
  }

  function togglePanel(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (isOpen) {
      closePanel();
    } else {
      openPanel();
    }
  }

  // Initial state
  $panel.hide();

  $floating.append($panel);

  $trigger.on("click", togglePanel);

  $panel.on("click", function (event) {
    event.stopPropagation();
  });

  updateState();

  var controller = {
    open: openPanel,
    close: closePanel,
    toggle: togglePanel,
    isOpen: function () {
      return isOpen;
    },
    destroy: function () {
      isOpen = false;
      removeDocumentListeners();
      stopHeightTracking();
      $trigger.off("click", togglePanel);
      $panel.remove();
    },
  };

  $floating.data("ghlRwPanel", controller);
  return controller;
}

/* Picks the panel from settings.panel_type ("pop_up" by default or
 * "slide_in"), like PanelWidget.jsx does. Floating, card and rating call this
 * so the user can choose either panel. */
function ghlRwCreatePanel(
  $,
  reviews,
  settings,
  position,
  $mount,
  $trigger,
  onStateChange,
  place,
) {
  settings = settings || {};

  var panel;

  if (settings.panel_type === "slide_in") {
    panel = ghlRwCreateSlideInPanel(
      $,
      reviews,
      settings,
      $mount,
      $trigger,
      onStateChange,
      place,
    );
  } else {
    panel = ghlRwCreateFloatingPanel(
      $,
      reviews,
      settings,
      position,
      $mount,
      $trigger,
      onStateChange,
    );
  }

  return panel;
}
