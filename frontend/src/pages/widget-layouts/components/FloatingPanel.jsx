import { useEffect, useLayoutEffect, useRef } from "react";
import ReviewCard from "../../layout-settings/components/ReviewCard";

export default function FloatingPanel({
  open,
  onClose,
  reviews = [],
  settings = {},
  position = "bottom-right",
  triggerRef,
}) {
  const panelRef = useRef(null);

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

  useLayoutEffect(() => {
    if (!panelRef.current) return;

    if (!open || !triggerRef?.current) {
      panelRef.current.style.maxHeight = "";
      return;
    }

    const updateHeight = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;

      if (!trigger || !panel) return;

      const stage =
        trigger.closest(".ghl-rw-preview-stage") ||
        trigger.closest(".ghl-rw-react-preview");

      if (!stage) {
        panel.style.maxHeight = "60vh";
        return;
      }

      const stageRect = stage.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();

      // Top positions open the panel below the trigger, bottom ones above it.
      const opensDown = position.startsWith("top-");

      const space = opensDown
        ? stageRect.bottom - triggerRect.bottom
        : triggerRect.top - stageRect.top;

      // Rects are scaled when the preview is shrunk; maxHeight is not.
      const scale = stage.offsetHeight
        ? stageRect.height / stage.offsetHeight
        : 1;

      panel.style.maxHeight = `${Math.max(100, space / scale - 35)}px`;
    };

    updateHeight();

    window.addEventListener("resize", updateHeight);

    const observer = new ResizeObserver(updateHeight);

    observer.observe(triggerRef.current);

    return () => {
      window.removeEventListener("resize", updateHeight);
      observer.disconnect();
    };
  }, [open, position, triggerRef]);

  return (
    <div
      ref={panelRef}
      className={`ghl-rw-floating-panel ${open ? "is-open" : ""}`}
      aria-hidden={!open}
    >
      {reviews.map((review) => (
        <div
          key={review.id}
          className="ghl-rw-floating-item"
        >
          <ReviewCard review={review} settings={settings} />
        </div>
      ))}
    </div>
  );
}
