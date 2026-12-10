import { useEffect, useRef, useState } from "react";

const VALID_COLOR =
  /^(#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|transparent)$/;

const PRESET_COLORS = [
  "#000000",
  "#FF0000",
  "#00FF00",
  "#0000FF",
  "#FF00FF",
  "#008000",
  "#8B0000",
  "#FFD700",
  "#003366",
  "transparent",
];

export default function InputColor({
  label,
  value,
  onChange,
  ariaLabel,
  fallback,
  resetLabel = "Reset",
}) {
  const [open, setOpen] = useState(false);
  const currentValue = value || fallback || "";
  const [draft, setDraft] = useState(currentValue);

  const containerRef = useRef(null);
  const pickerRef = useRef(null);
  const textRef = useRef(null);
  const previewRef = useRef(null);

  const pendingColorRef = useRef(currentValue);
  const commitTimeoutRef = useRef(null);

  const showFallback = fallback !== undefined;
  const isDefault = showFallback && !value;

  // Sync external value changes.
  useEffect(() => {
    pendingColorRef.current = currentValue;
    setDraft(currentValue);
  }, [currentValue]);

  // Cleanup timeout.
  useEffect(() => {
    return () => clearTimeout(commitTimeoutRef.current);
  }, []);

  // Outside click and Escape handling.
  useEffect(() => {
    const onClickAway = (e) => {
      if (
        open &&
        containerRef.current &&
        !containerRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onClickAway, true);
    document.addEventListener("keydown", onKey, true);

    return () => {
      document.removeEventListener("mousedown", onClickAway, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  // Commit selected color.
  const commitColor = (color) => {
    clearTimeout(commitTimeoutRef.current);

    pendingColorRef.current = color;
    setDraft(color);
    onChange(color);
  };

  // Update visual preview without triggering React renders.
  // Commit after 200ms of inactivity.
  const previewColor = (color) => {
    pendingColorRef.current = color;

    if (previewRef.current) {
      previewRef.current.style.backgroundColor = color;
    }

    if (textRef.current) {
      textRef.current.value = color;
    }

    clearTimeout(commitTimeoutRef.current);

    commitTimeoutRef.current = setTimeout(() => {
      commitColor(color);
    }, 200);
  };

  // Preset selection.
  const handlePick = (color) => {
    commitColor(color);
  };

  // Free text input.
  const handleTextChange = (next) => {
    setDraft(next);

    if (VALID_COLOR.test(next)) {
      commitColor(next);
    }
  };

  // Reset to fallback.
  const handleReset = () => {
    clearTimeout(commitTimeoutRef.current);

    pendingColorRef.current = fallback;
    setDraft(fallback);

    if (previewRef.current) {
      previewRef.current.style.backgroundColor = fallback;
    }

    onChange("");
  };

  return (
    <div className="flex items-start justify-between gap-3">
      <div ref={containerRef} className="relative">
        <div className="flex items-center gap-3">
          <button
            ref={previewRef}
            type="button"
            className="h-9 w-9 rounded-md border border-gray-300"
            aria-label={ariaLabel}
            style={{ backgroundColor: currentValue }}
            onClick={() => setOpen((v) => !v)}
          />

          <div>
            <div className="font-medium text-gray-800">{label}</div>

            <div className="text-xs text-gray-500">{currentValue}</div>
          </div>
        </div>

        {open && (
          <div
            className="absolute left-0 z-10 mt-2 w-56 rounded-md border border-gray-200 bg-white p-2 shadow-lg"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-5 gap-1">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="h-6 w-6 rounded border border-gray-200 cursor-pointer"
                  style={{ backgroundColor: c }}
                  aria-label={
                    c === "transparent" ? "Choose transparent" : `Choose ${c}`
                  }
                  onClick={() => handlePick(c)}
                />
              ))}
            </div>

            <div className="mt-2 flex items-center gap-2">
              <input
                ref={pickerRef}
                type="color"
                className="h-8 w-10 cursor-pointer rounded border border-gray-300"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(currentValue)
                    ? currentValue
                    : "#000000"
                }
                onInput={(e) => {
                  previewColor(e.target.value);
                }}
                onChange={(e) => {
                  commitColor(e.target.value);
                }}
              />

              <input
                ref={textRef}
                type="text"
                className="h-8 w-24 rounded border border-gray-300 px-2 text-xs"
                defaultValue={currentValue}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="#000000"
              />
            </div>
          </div>
        )}
      </div>

      {showFallback && (
        <button
          type="button"
          disabled={isDefault}
          onClick={handleReset}
          className="mt-1 shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-default disabled:text-gray-300 disabled:hover:bg-transparent"
        >
          {isDefault ? "Auto" : resetLabel}
        </button>
      )}
    </div>
  );
}
