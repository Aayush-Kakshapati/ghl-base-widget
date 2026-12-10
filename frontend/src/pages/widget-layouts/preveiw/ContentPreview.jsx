import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { has } from "../utils/widgetTheme";

export default function ContentPreview({ children, settings = {} }) {
  const boxRef = useRef(null);
  const [overflowing, setOverflowing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const isViewMore = settings.loading_choice === "view-more";
  const isScroll = !isViewMore && Boolean(settings.enable_custom_height);
  const viewport = has(settings.viewport_height)
    ? Number(settings.viewport_height)
    : 300;

  // Measure the natural height (the runtime does this once the box is attached).
  useLayoutEffect(() => {
    const box = boxRef.current;

    if (!isViewMore || !box) {
      setOverflowing(false);
      return;
    }

    const previous = box.style.height;
    box.style.height = "auto";
    setOverflowing(box.scrollHeight > viewport + 1);
    box.style.height = previous;
  });

  useEffect(() => {
    setExpanded(false);
  }, [isViewMore, viewport]);

  const clipped = isViewMore && overflowing && !expanded;

  return (
    <div
      className={`ghl-rw-content-wrap${
        isViewMore && overflowing ? " has-toggle" : ""
      }`}
    >
      <div
        ref={boxRef}
        className={`ghl-rw-content${clipped ? " is-clip" : ""}${
          isScroll ? " is-scroll" : ""
        }`}
        style={clipped || isScroll ? { height: `${viewport}px` } : undefined}
      >
        {children}
      </div>

      {isViewMore && overflowing && (
        <button
          type="button"
          className="ghl-rw-toggle"
          aria-label={expanded ? "View less reviews" : "View more reviews"}
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? "▴" : "▾"}
        </button>
      )}
    </div>
  );
}
