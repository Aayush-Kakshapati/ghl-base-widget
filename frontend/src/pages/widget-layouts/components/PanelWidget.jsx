import { useState, useRef } from "react";
import FloatingPanel from "./FloatingPanel";
import SlideInPanel from "./SlideInPanel";

export default function PanelWidget({
  children,
  reviews = [],
  settings = {},
  place,
  position = "bottom-right",
  startOpen = false,
  panelType,
  static: isStatic = false,
}) {
  const [open, setOpen] = useState(startOpen);
  const triggerRef = useRef(null);

  const toggle = (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    setOpen((current) => !current);
  };

  const close = () => setOpen(false);

  const activePanelType = panelType || settings.panel_type || "pop_up";
  const api = { open, toggle, close, triggerRef };

  return (
    <>
      <div
        className={
          isStatic
            ? "ghl-rw-static"
            : `ghl-rw-floating ghl-rw-floating--${position}`
        }
        onClick={(event) => event.stopPropagation()}
      >
        {children(api)}

        {activePanelType === "pop_up" && (
          <FloatingPanel
            open={open}
            onClose={close}
            reviews={reviews}
            settings={settings}
            position={position}
            triggerRef={triggerRef}
          />
        )}
      </div>

      {activePanelType == "slide_in" && (
        <SlideInPanel
          open={open}
          onClose={close}
          reviews={reviews}
          settings={settings}
          triggerRef={triggerRef}
          place={place}
        />
      )}
    </>
  );
}
