import StarRating from "../../layout-settings/components/StarRating";
import ContentPreview from "./ContentPreview";
import PanelWidget from "../components/PanelWidget";
import POSITIONS from "../utils/layoutUtils";
import { formatRating } from "../utils/widgetTheme";

export default function CardPreview({ reviews = [], settings = {}, place }) {
  const position = POSITIONS.includes(settings.floating_position)
    ? settings.floating_position
    : "bottom-right";

  const average = Number(place?.rating) || 0;

  let count =
    place?.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  const showThumbnail =
    settings.enable_thumbnail !== false && place?.thumbnailUrl;

  return (
    <ContentPreview settings={settings}>
      <PanelWidget reviews={reviews} settings={settings} place={place} position={position}>
        {({ open, toggle, triggerRef }) => (
          <button
            ref={triggerRef}
            type="button"
            className={`ghl-rw-card-widget ghl-rw-card-widget--${position}`}
            onClick={toggle}
            aria-expanded={open}
            aria-label={open ? "Close reviews" : "Open reviews"}
          >
            <div className= "ghl-rw-cardwimg">
              {showThumbnail && (
                <img
                  src={place.thumbnailUrl}
                  alt={place?.title || "Place"}
                  className="ghl-rw-thumbnail"
                />
              )}
              <div className="ghl-rw-card-widget-heading">
                <div className="ghl-rw-card-widget-info">
                  <div className="ghl-rw-place ghl-rw-card-widget-title">
                    {place?.title || "Reviews"}
                  </div>

                  <div className="ghl-rw-card-widget-rating">
                    <StarRating value={average} />

                    <span className="ghl-rw-card-widget-average">
                      {formatRating(average)}
                    </span>
                  </div>
                  <span className="ghl-rw-card-widget-count">
                    {count} {count === 1 ? "review" : "reviews"}
                  </span>
                </div>
              </div>
            </div>
          </button>
        )}
      </PanelWidget>
    </ContentPreview>
  );
}
