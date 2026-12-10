function ghlRwApplyDraft($, payload, config) {
  // Reviews and place remain API-backed; only widget settings are overlaid.
  var draft = config.draft_settings;
  if (!draft) return payload;
  if (config.draft_expires_at && Date.now() > config.draft_expires_at)
    return payload;

  payload = payload || {};
  payload.widget_settings = $.extend({}, payload.widget_settings, draft);
  return payload;
}

function ghlInit($, config) {
  var root = document.getElementById(config.element_id);

  var $root = $(root);

  /* Don't initialize the same widget twice. */
  if (!$root.length || $root.data("ghlRwInit")) {
    return;
  }

  $root.data("ghlRwInit", true);

  function load() {
    var previewIsCurrent =
      config.preview_payload &&
      (!config.preview_payload_expires_at ||
        Date.now() <= config.preview_payload_expires_at);

    if (previewIsCurrent) {
      ghlRwRender($, $root, config.preview_payload);
      window.addEventListener("message", function (event) {
        var message = event.data;
        if (
          event.source !== window.parent ||
          !message ||
          message.type !== "ghl-rw-preview-update" ||
          !message.payload ||
          typeof message.payload !== "object"
        ) {
          return;
        }

        ghlRwRender($, $root, message.payload);
      });
      return;
    }

    // ghlRwShowStatus($, $root, "Loading reviews\u2026", "loading");
    ghlRwLoadReviews($, config)
      .done(function (payload) {
        ghlRwRender($, $root, ghlRwApplyDraft($, payload || {}, config));
      })
      .fail(function (xhr, textStatus) {
        ghlRwHandleLoadError($, $root, xhr, textStatus);
      });
  }

  /* Initial request. */
  load();
}

/* Public entry point called by createJs.js. */
function ghlBoot(config) {
  ghlRwWithJQuery(function ($) {
    ghlInit($, config);
  });
}
