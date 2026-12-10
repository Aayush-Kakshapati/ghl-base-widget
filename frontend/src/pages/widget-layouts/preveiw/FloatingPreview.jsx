import StarRating from "../../layout-settings/components/StarRating";
import ContentPreview from "./ContentPreview";
import PanelWidget from "../components/PanelWidget";
import POSITIONS from "../utils/layoutUtils";
import { formatRating } from "../utils/widgetTheme";

export default function FloatingPreview({
  reviews = [],
  settings = {},
  place,
  startOpen = false,
}) {
  const position = POSITIONS.includes(settings.floating_position)
    ? settings.floating_position
    : "bottom-right";

  const average = Number(place?.rating) || 0;
  const count = place?.rating_count ?? reviews.length;

  return (
    <ContentPreview settings={settings}>
      <PanelWidget
        reviews={reviews}
        settings={settings}
        place={place}
        position={position}
        startOpen={startOpen}
      >
        {({ open, toggle, triggerRef }) => (
          <button
            ref={triggerRef}
            type="button"
            className="ghl-rw-floating-trigger"
            onClick={toggle}
            aria-expanded={open}
            aria-label={open ? "Close reviews" : "Open reviews"}
          >
            <span className={`ghl-rw-floating-icon${open ? " is-close" : ""}`}>
              {open ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : (
                <StarRating value={1} single />
              )}
            </span>

            <span className="ghl-rw-floating-content">
              <span className="ghl-rw-place ghl-rw-floating-title">
                {place?.title || "Reviews"}
              </span>

              <span className="ghl-rw-floating-summary">
                {formatRating(average)} · {count}{" "}
                {count === 1 ? "review" : "reviews"}
              </span>
            </span>
          </button>
        )}
      </PanelWidget>
    </ContentPreview>
  );
}
