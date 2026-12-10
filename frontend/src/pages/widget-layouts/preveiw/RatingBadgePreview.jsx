import StarRating from "../../layout-settings/components/StarRating";
import ContentPreview from "./ContentPreview";
import PanelWidget from "../components/PanelWidget";
import POSITIONS from "../utils/layoutUtils";
import { formatRating } from "../utils/widgetTheme";

export default function RatingBadgePreview({
  reviews = [],
  settings = {},
  place,
}) {
  const position = POSITIONS.includes(settings.floating_position)
    ? settings.floating_position
    : "bottom-right";

  const average = Number(place?.rating) || 0;

  let count =
    place?.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = `${(count / 1000).toFixed(2)}k`;
  }

  return (
    <ContentPreview settings={settings}>
      <PanelWidget reviews={reviews} settings={settings} place={place} position={position}>
        {({ open, toggle, triggerRef }) => (
          <button
            ref={triggerRef}
            type="button"
            className={`ghl-rw-badge ghl-rw-badge--${position}`}
            onClick={toggle}
            aria-expanded={open}
            aria-label={open ? "Close reviews" : "Open reviews"}
          >
            <StarRating value={5} single />

            <span className="ghl-rw-badge-average">{formatRating(average)}</span>

            <span className="ghl-rw-divider" />

            <span className="ghl-rw-badge-count">
              {count} {Number(count) === 1 ? "review" : "reviews"}
            </span>
          </button>
        )}
      </PanelWidget>
    </ContentPreview>
  );
}
