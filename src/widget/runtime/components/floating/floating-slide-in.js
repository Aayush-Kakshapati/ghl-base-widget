function ghlRwCreateSlideInPanel(
  $,
  reviews,
  settings,
  $mount,
  $trigger,
  onStateChange,
  place,
) {
  reviews = reviews || [];
  settings = settings || {};
  place = place || {};

  var isOpen = false;

  var average = Number(place.rating) || 0;

  var count =
    place.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  var showThumbnail = settings.enable_thumbnail !== false && place.thumbnailUrl;

  var $overlay = $("<div>", {
    class: "ghl-rw-slide-overlay",
    "aria-hidden": "true",
  });

  var $panel = $("<div>", {
    class: "ghl-rw-slide-panel",
    role: "dialog",
    "aria-modal": "true",
  });

  /* Header */
  var $heading = $("<div>", { class: "ghl-rw-slide-heading" });

  if (showThumbnail) {
    $heading.append(
      $("<img>", {
        class: "ghl-rw-slide-thumbnail",
        src: place.thumbnailUrl,
        alt: place.title || "Place",
      }),
    );
  }

  var $headingContent = $("<div>", { class: "ghl-rw-slide-heading-content" });

  $headingContent.append(
    $("<h3>", {
      class: "ghl-rw-slide-title",
      text: place.title || "Reviews",
    }),
  );

  var $meta = $("<div>", { class: "ghl-rw-slide-meta" });

  $meta
    .append(
      $("<span>", {
        class: "ghl-rw-slide-rating",
        text: ghlRwFormatRating(average),
      }),
    )
    .append(ghlRwRenderStars($, average))
    .append($("<span>", { class: "ghl-rw-slide-meta-divider" }))
    .append(
      $("<span>", {
        class: "ghl-rw-slide-count",
        text: count + " Reviews",
      }),
    );

  $headingContent.append($meta);
  $heading.append($headingContent);

  var $close = $("<button>", {
    type: "button",
    class: "ghl-rw-slide-close",
    "aria-label": "Close reviews",
    html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  }).on("click", function (event) {
    event.stopPropagation();
    closePanel();
  });

  $panel.append(
    $("<div>", { class: "ghl-rw-slide-header" })
      .append($heading)
      .append($close),
  );

  /* Reviews */
  var $content = $("<div>", { class: "ghl-rw-slide-content" });

  reviews.forEach(function (review) {
    var $item = $("<div>", { class: "ghl-rw-floating-item" });

    $item.append(ghlRwRenderReviewCard($, review, settings));

    $content.append($item);
  });

  $panel.append($content);
  $overlay.append($panel);

  /* Outside click and Escape */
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

    $overlay.attr("aria-hidden", isOpen ? "false" : "true");
    $overlay.toggleClass("is-open", isOpen);
    $panel.toggleClass("is-open", isOpen);

    if (typeof onStateChange === "function") {
      onStateChange(isOpen);
    }
  }

  function openPanel() {
    if (isOpen) return;

    isOpen = true;

    addDocumentListeners();
    updateState();
  }

  function closePanel() {
    if (!isOpen) return;

    isOpen = false;

    removeDocumentListeners();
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

  $overlay.on("click", function (event) {
    event.stopPropagation();

    if (event.target === event.currentTarget) {
      closePanel();
    }
  });

  $trigger.on("click", togglePanel);

  $mount.append($overlay);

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
      $trigger.off("click", togglePanel);
      $overlay.remove();
    },
  };

  $mount.data("ghlRwPanel", controller);
  return controller;
}
