import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ReviewCard from "../../layout-settings/components/ReviewCard";
import ContentPreview from "./ContentPreview";

const SCROLL_SPEED = {
  slow: 30,
  normal: 45,
  fast: 60,
};
const AUTOPLAY_MS = { slow: 10000, normal: 6000, fast: 4000 };
const SLIDE_MS = 800;

function Carousel({ reviews, settings }) {
  const gap = parseInt(settings.card_padding, 10) || 14;
  const perView = Math.max(
    1,
    Math.min(parseInt(settings.items_per_row, 10) || 3, reviews.length),
  );
  // animation_type picks the mode; display_type is the layout name.
  const mode = settings.animation_type === "slide" ? "slide" : "scroll";
  const loops = reviews.length > perView;

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const carouselRef = useRef(null);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const readMoreFocusedRef = useRef(false);

  const [scrollDistance, setScrollDistance] = useState(0);
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  const [snap, setSnap] = useState(false);

  // Measure after layout and whenever the viewport resizes.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!loops || !viewport || !track) return undefined;

    const measure = () => {
      const items = track.children;
      if (!items.length) return;

      if (mode === "scroll" && items[reviews.length]) {
        setScrollDistance(
          items[reviews.length].offsetLeft - items[0].offsetLeft,
        );
      } else if (mode === "slide") {
        setStep(items[0].offsetWidth + gap);
      }
    };

    measure();

    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [loops, mode, gap, perView, reviews.length]);

  // Slide autoplay (paused while hovered).
  useEffect(() => {
    if (mode !== "slide" || !loops) return undefined;

    const interval =
      AUTOPLAY_MS[settings.animation_speed] || AUTOPLAY_MS.normal;
    const timer = window.setInterval(() => {
      if (
        (hoveredRef.current && !readMoreFocusedRef.current) ||
        focusedRef.current ||
        carouselRef.current?.classList.contains("has-expanded-review") ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      ) {
        return;
      }
      setSnap(false);
      setIndex((current) => Math.min(current + 1, reviews.length));
    }, interval);

    return () => window.clearInterval(timer);
  }, [mode, loops, settings.animation_speed, reviews.length]);

  // Keep the index valid if the review list shrinks.
  useEffect(() => {
    setIndex((current) => (current > reviews.length ? 0 : current));
  }, [reviews.length]);

  // Clone the first `perView` cards so the loop is seamless.
  const items = loops ? [...reviews, ...reviews.slice(0, perView)] : reviews;

  const trackStyle = { gap: `${gap}px` };

  if (mode === "scroll" && loops) {
    trackStyle["--carousel-scroll-distance"] = `${-scrollDistance}px`;
    const speed = SCROLL_SPEED[settings.animation_speed] || SCROLL_SPEED.normal;

    trackStyle.animationDuration = `${scrollDistance / speed}s`;
  }

  if (mode === "slide") {
    trackStyle.left = `${-(index * step)}px`;
    trackStyle.transition = snap ? "none" : `left ${SLIDE_MS}ms linear`;
  }

  return (
    <div
      ref={carouselRef}
      className="ghl-rw-carousel"
      data-display-type={mode}
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      onFocus={(event) => {
        readMoreFocusedRef.current = Boolean(
          event.target.closest(".ghl-rw-readmore"),
        );
        focusedRef.current = !readMoreFocusedRef.current;
        carouselRef.current?.classList.toggle(
          "has-read-more-focus",
          readMoreFocusedRef.current,
        );
        carouselRef.current?.classList.toggle(
          "has-carousel-focus",
          focusedRef.current,
        );
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          focusedRef.current = false;
          readMoreFocusedRef.current = false;
          carouselRef.current?.classList.remove(
            "has-read-more-focus",
            "has-carousel-focus",
          );
        }
      }}
    >
      <div
        ref={viewportRef}
        className="ghl-rw-carousel-viewport"
        style={{
          "--carousel-items-per-view": perView,
          "--carousel-gap": `${gap}px`,
        }}
      >
        <div
          ref={trackRef}
          className="ghl-rw-carousel-track"
          style={trackStyle}
          onTransitionEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            if (mode === "slide" && index >= reviews.length) {
              setSnap(true);
              setIndex(0);
            }
          }}
        >
          {items.map((review, i) => (
            <div
              key={`${review.id || ""}-${i}`}
              className="ghl-rw-carousel-item"
            >
              <ReviewCard review={review} settings={settings} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CarouselPreview({ reviews = [], settings = {} }) {
  if (!reviews.length) return null;

  return (
    <ContentPreview settings={settings}>
      <Carousel reviews={reviews} settings={settings} />
    </ContentPreview>
  );
}
