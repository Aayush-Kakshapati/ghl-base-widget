import StarRating from "../../layout-settings/components/StarRating";
import { formatRating, has } from "../../widget-layouts/utils/widgetTheme";

export default function PlaceHeading({ reviews = [], place, settings = {} }) {
  const average = Number(place?.rating) || 0;

  var count = has(place?.rating_count)
    ? Number(place.rating_count)
    : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  const alignment = settings.heading_alignment || "center";
  const showThumbnail =
    settings.enable_thumbnail !== false && place?.thumbnailUrl;

  return (
    <div className={`ghl-rw-header ghl-rw-header--${alignment}`}>
      {showThumbnail && alignment !== "right" && (
        <img
          src={place.thumbnailUrl}
          alt={place?.title || "Place"}
          className="ghl-rw-thumbnail"
        />
      )}

      <div
        className={`ghl-rw-content ${alignment === "right" ? "items-end" : ""}`}
      >
        <h2 className="ghl-rw-place">{place?.title || "Reviews"}</h2>

        <div className="ghl-rw-meta">
          <div className="ghl-rw-meta-item">
            <span className="font-semibold ghl-rw-header-text">{formatRating(average)}</span>
            <StarRating settings={settings} value={average} />
          </div>

          <span className="ghl-rw-divider" />

          <div className="ghl-rw-meta-item">
            <span className="ghl-rw-count font-medium">{count}</span>
            <span className="ghl-rw-meta-label text-sm text-gray-500">
              Reviews
            </span>
          </div>
        </div>
      </div>

      {showThumbnail && alignment === "right" && (
        <img
          src={place.thumbnailUrl}
          alt={place?.title || "Place"}
          className="ghl-rw-thumbnail"
        />
      )}
    </div>
  );
}
