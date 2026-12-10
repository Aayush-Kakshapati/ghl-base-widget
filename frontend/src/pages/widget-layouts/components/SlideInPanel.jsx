import { useEffect, useRef } from "react";
import ReviewCard from "../../layout-settings/components/ReviewCard";
import StarRating from "../../layout-settings/components/StarRating";
import { formatRating, has } from "../../widget-layouts/utils/widgetTheme";

export default function SlideInPanel({
  open,
  onClose,
  reviews = [],
  settings = {},
  triggerRef,
  place,
}) {
  const panelRef = useRef(null);

  // Outside click and Escape handling
  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      const target = event.target;

      if (!(target instanceof Element)) return;

      if (panelRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;

      const previewRoot = panelRef.current?.closest(
        ".ghl-rw-root[data-react-preview]",
      );
      if (previewRoot && !previewRoot.contains(target)) return;

      onClose?.();
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose, triggerRef]);

  const average = Number(place?.rating) || 0;

  let count = has(place?.rating_count)
    ? Number(place.rating_count)
    : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }

  const showThumbnail =
    settings.enable_thumbnail !== false && place?.thumbnailUrl;

  return (
    <div
      className={`ghl-rw-slide-overlay ${open ? "is-open" : ""}`}
      aria-hidden={!open}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div
        ref={panelRef}
        className={`ghl-rw-slide-panel ${open ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="ghl-rw-slide-header">
          <div className="ghl-rw-slide-heading">
            {showThumbnail && (
              <img
                src={place.thumbnailUrl}
                alt={place?.title || "Place"}
                className="ghl-rw-slide-thumbnail"
              />
            )}

            <div className="ghl-rw-slide-heading-content">
              <h3 className="ghl-rw-slide-title">
                {place?.title || "Reviews"}
              </h3>

              <div className="ghl-rw-slide-meta">
                <span className="ghl-rw-slide-rating">
                  {formatRating(average)}
                </span>

                <StarRating value={average} />

                <span className="ghl-rw-slide-meta-divider" />

                <span className="ghl-rw-slide-count">{count} Reviews</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="ghl-rw-slide-close"
            aria-label="Close reviews"
            onClick={() => onClose?.()}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="ghl-rw-slide-content">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="ghl-rw-floating-item"
            >
              <ReviewCard review={review} settings={settings} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
