import { useEffect, useRef, useState } from "react";

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  totalReviews,
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const options = Array.from(
    { length: Math.floor((max - min) / step) + 1 },
    (_, index) => min + index * step,
  );

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = (optionValue) => {
    const num = Number(optionValue);

    if (Number.isNaN(num)) return;

    const clamped = Math.min(Math.max(num, min), max);

    onChange(clamped);
    setOpen(false);
  };

  return (
    <div className="group">
      <div className="mb-2 flex items-center justify-between">
        <label className="block text-[13px] font-semibold tracking-[-0.01em] text-gray-800">
          {label}
        </label>
      </div>

      <div className="flex items-center gap-2">
        <div ref={dropdownRef} className="relative w-28">
          {/* Trigger */}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className={`
              flex h-11 w-full items-center justify-between
              rounded-xl border bg-gray-50/80
              px-3.5 text-sm font-semibold text-gray-900
              outline-none transition-all duration-200
              hover:border-gray-300 hover:bg-white
              ${
                open
                  ? "border-indigo-400 bg-white ring-4 ring-indigo-50"
                  : "border-gray-200 shadow-sm"
              }
            `}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            <span>{value ?? ""}</span>

            <svg
              className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
                open ? "rotate-180 text-indigo-500" : ""
              }`}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          {/* Dropdown */}
          {open && (
            <div
              className="
                absolute left-0 top-[calc(100%+6px)] z-50 w-full
                overflow-hidden rounded-lg
                border border-gray-100
                bg-white
                p-1
                shadow-lg shadow-gray-200/60
                ring-1 ring-black/[0.03]
                animate-in fade-in zoom-in-95 duration-100
              "
              role="listbox"
            >
              <div className="max-h-60 overflow-y-auto">
                {options.map((optionValue) => {
                  const selected = Number(value) === optionValue;

                  return (
                    <button
                      key={optionValue}
                      type="button"
                      onClick={() => handleSelect(optionValue)}
                      className={`
                        flex w-full items-center justify-between
                        rounded-lg px-3 py-2
                        text-left text-sm font-medium
                        transition-colors duration-100
                        ${
                          selected
                            ? "bg-indigo-50 text-indigo-600"
                            : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                        }
                      `}
                      role="option"
                      aria-selected={selected}
                    >
                      <span>{optionValue}</span>

                      {selected && (
                        <svg
                          className="h-4 w-4 text-indigo-500"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.42 0l-3.25-3.25a1 1 0 111.42-1.42l2.54 2.54 6.54-6.54a1 1 0 011.42 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {suffix && (
          <span className="text-xs font-medium text-gray-400">{suffix}</span>
        )}
      </div>

      {totalReviews !== undefined && (
        <p className="mt-2 text-[11px] font-medium text-gray-400">
          {totalReviews.toLocaleString()} reviews available
        </p>
      )}
    </div>
  );
}

export default NumberField;
