import { useLayoutEffect, useRef, useState } from "react";
import StarRating from "./StarRating";
import {
  getAvatarStyle,
  getCardShadow,
  getFontFamily,
  getLinkColor,
} from "../../widget-layouts/utils/styleUtils";

export default function ReviewCard({
  review,
  settings,
  compact = false,
}) {
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef(null);
  const scrollWrapRef = useRef(null);
  const scrollTextRef = useRef(null);
  const animationFrameRef = useRef(null);
  const pendingStartHeightRef = useRef(null);

  const reviewText = String(review.review || "");
  const textMode = settings.review_text_display || "scroll";

  const characterLimit = Math.max(1, Number(settings.review_text_limit) || 75);

  const hasMoreText = reviewText.length > characterLimit;
  const isLimitedScroll = textMode === "scroll" && hasMoreText;
  const isReadMore = textMode === "read-more" && hasMoreText;
  const expandedReadMore = isReadMore && expanded;

  useLayoutEffect(() => {
    const text = scrollTextRef.current;
    const wrapper = scrollWrapRef.current;
    if (!isLimitedScroll || !text || !wrapper) {
      if (wrapper) wrapper.style.maxHeight = "";
      return undefined;
    }

    const measureLimit = () => {
      const textNode = text.firstChild;
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;

      const range = document.createRange();
      range.setStart(textNode, 0);
      range.setEnd(textNode, Math.min(characterLimit, textNode.length));
      if (typeof range.getClientRects !== "function") return;

      const rects = range.getClientRects();
      if (!rects.length) return;

      const wrapperTop = wrapper.getBoundingClientRect().top;
      const limitHeight = rects[rects.length - 1].bottom - wrapperTop;
      if (limitHeight > 0) {
        wrapper.style.maxHeight = `${Math.ceil(limitHeight)}px`;
      }
    };

    measureLimit();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureLimit);
      return () => window.removeEventListener("resize", measureLimit);
    }

    const observer = new ResizeObserver(measureLimit);
    observer.observe(text);
    return () => observer.disconnect();
  }, [characterLimit, isLimitedScroll, reviewText]);

  const visibleText =
    textMode === "truncate" && hasMoreText
      ? `${reviewText.slice(0, characterLimit)}...`
      : textMode === "read-more" && hasMoreText && !expanded
        ? `${reviewText.slice(0, characterLimit)}...`
        : reviewText;
  const readMoreButton = (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={() => {
        const card = cardRef.current;
        window.cancelAnimationFrame(animationFrameRef.current);
        if (card) {
          const currentHeight = card.getBoundingClientRect().height;
          pendingStartHeightRef.current = currentHeight;
          card.style.transition = "none";
          card.style.height = `${currentHeight}px`;
          card.classList.add("is-read-more-animating");
          void card.offsetHeight;
        }
        setExpanded((current) => !current);
      }}
      className="ghl-rw-readmore"
      style={{
        color: getLinkColor(settings),
      }}
    >
      {expanded ? "Read Less" : "Read More"}
    </button>
  );

  useLayoutEffect(() => {
    const card = cardRef.current;
    const startHeight = pendingStartHeightRef.current;
    pendingStartHeightRef.current = null;
    if (!isReadMore || !card || startHeight === null) return undefined;

    card.classList.add("is-read-more-animating");
    card.style.transition = "none";
    card.style.height = `${startHeight}px`;
    card.style.overflow = "hidden";
    void card.offsetHeight;

    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;
    card.style.height = "";
    card.style.overflow = "";
    const targetHeight = card.getBoundingClientRect().height;
    if (reducedMotion || Math.abs(targetHeight - startHeight) < 1) {
      card.style.height = "";
      card.style.overflow = "";
      card.style.transition = "";
      card.classList.remove("is-read-more-animating");
      return undefined;
    }

    card.style.height = `${startHeight}px`;
    card.style.overflow = "hidden";
    void card.offsetHeight;
    animationFrameRef.current = window.requestAnimationFrame(() => {
      card.style.transition = "height 320ms cubic-bezier(0.2, 0.8, 0.2, 1)";
      card.style.height = `${targetHeight}px`;
    });

    return () => {
      window.cancelAnimationFrame(animationFrameRef.current);
    };
  }, [expandedReadMore, isReadMore]);

  useLayoutEffect(() => {
    const carousel = cardRef.current?.closest(".ghl-rw-carousel");
    if (!carousel) return;

    carousel.classList.toggle(
      "has-expanded-review",
      Boolean(carousel.querySelector(".ghl-rw-card.is-read-more-expanded")),
    );
  }, [expandedReadMore]);

  function finishReadMoreAnimation(event) {
    if (event.target !== cardRef.current || event.propertyName !== "height") {
      return;
    }

    window.cancelAnimationFrame(animationFrameRef.current);
    const card = cardRef.current;
    card.style.height = "";
    card.style.overflow = "";
    card.style.transition = "";
    card.classList.remove("is-read-more-animating");
  }

  return (
    <div
      ref={cardRef}
      onTransitionEnd={finishReadMoreAnimation}
      className={`ghl-rw-card flex min-w-0 flex-col transition-[background-color,color,border-color,border-radius,padding,font-size,box-shadow] duration-200 ease-out ${
        [
          settings.fixed_item_height && "is-fixed-height",
          expandedReadMore && "is-read-more-expanded",
          textMode === "truncate" && "is-text-truncate",
        ]
          .filter(Boolean)
          .join(" ")
      }`}
      style={{
        background: settings.background_color,
        color: settings.text_color,
        borderColor: settings.border_color,
        borderWidth: settings.card_border_width ?? 1,
        borderStyle: "solid",
        borderRadius: settings.card_border_radius,
        boxShadow: getCardShadow(settings),
        fontFamily: getFontFamily(settings),
        fontWeight: settings.font_weight ?? 400,
        padding: compact
          ? Math.max(8, settings.card_padding - 6)
          : settings.card_padding,
        fontSize: settings.font_size,
      }}
    >
      <div className="mb-2 flex shrink-0 items-center gap-2">
        {review.thumbnail ? (
          <img
            src={review.thumbnail}
            alt=""
            referrerPolicy="no-referrer"
            className="ghl-rw-avatar shrink-0 object-cover"
            style={getAvatarStyle(settings)}
          />
        ) : (
          <div
            className="ghl-rw-avatar ghl-rw-avatar-initial flex shrink-0 items-center justify-center text-xs font-semibold"
            style={{
              ...getAvatarStyle(settings),
              background: settings.border_color,
              color: settings.text_color,
            }}
          >
            {(review.name || "?").charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0">
          <p
            className="ghl-rw-name truncate"
            style={{
              color: settings.text_color,
              fontWeight: settings.reviewer_name_weight ?? 500,
            }}
          >
            {review.name || "Anonymous"}
          </p>

          <p className="ghl-rw-date truncate text-xs opacity-60">
            {review.date}
          </p>
        </div>
      </div>

      <StarRating
        value={review.rating}
        settings={settings}
        className="mb-1.5 shrink-0"
      />

      {reviewText && (
        <div
          ref={isLimitedScroll ? scrollWrapRef : null}
          className={`ghl-rw-review-text-wrap min-h-0 min-w-0 ${
            isReadMore ? "has-read-more" : "flex-1"
          } ${isLimitedScroll ? "is-scroll-limited" : ""} ${
            expandedReadMore ? "is-expanded" : ""
          } ${settings.fixed_item_height ? "is-fixed-height" : ""}`}
          style={{
            color: settings.text_color,
          }}
        >
          <div
            className={`ghl-rw-review-text-content ${
              expandedReadMore ? "custom-scrollbar" : ""
            }`}
          >
            <p
              ref={isLimitedScroll ? scrollTextRef : null}
              className={`ghl-rw-text text-pretty ${
                textMode === "truncate"
                  ? "overflow-hidden"
                  : textMode === "scroll"
                    ? "is-scroll"
                    : ""
              }`}
              style={{ overflowWrap: "anywhere" }}
            >
              {visibleText}
            </p>
          </div>
        </div>
      )}
      <div>{isReadMore && readMoreButton}</div>
    </div>
  );
}
