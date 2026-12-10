function ghlRwRequestHeaders(url) {
  var headers = { Accept: "application/json" };
  // Free ngrok answers browser fetches with a warning page that has no CORS
  // header. The skip header lets the request through to Django.
  if (typeof url === "string" && url.indexOf("ngrok") !== -1) {
    headers["ngrok-skip-browser-warning"] = "true";
  }
  return headers;
}

function ghlRwLoadReviews($, config) {
  return $.ajax({
    url: config.get_web_widget_data_url,
    type: "GET",
    dataType: "json",
    timeout: 15000,
    headers: ghlRwRequestHeaders(config.get_web_widget_data_url),

    data: {
      location_id: config.location_id,
      widget_setting_id: config.widget_setting_id,
      display_type: config.display_type,
    },
  });
}

function ghlRwHandleLoadError($, $root, xhr, textStatus) {
  var body = xhr && xhr.responseJSON ? xhr.responseJSON : {};

  if (window.console) {
    console.error(
      "[reviews-widget] load failed:",
      body.code || textStatus,
      body.error || "",
    );
  }

  // ghlRwShowStatus($, $root, "", "error");
}
