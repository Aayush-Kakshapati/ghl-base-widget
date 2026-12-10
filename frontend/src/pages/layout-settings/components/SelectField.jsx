import { useEffect, useRef, useState } from "react";

export default function SelectField({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const selectedOption = options.find(
    (option) => String(option.value) === String(value),
  );

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleSelect = (option) => {
    onChange(option.value);
    setOpen(false);
  };

  return (
    <div className="flex items-center justify-between gap-4">
      <label className="min-w-0 flex-1 text-[13px] font-semibold tracking-[-0.01em] text-gray-800">
        {label}
      </label>

      <div ref={dropdownRef} className="relative w-40 max-w-[55%] shrink-0">
        {/* Trigger */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`
            flex h-10 w-full items-center justify-between
            gap-2 rounded-xl border
            bg-gray-50/80 px-3
            text-sm font-semibold text-gray-900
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
          <span className="truncate">
            {selectedOption?.label ?? String(value ?? "")}
          </span>

          <svg
            className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 ${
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

        {/* Options */}
        {open && (
          <div
            className="
              absolute right-0 top-[calc(100%+6px)] z-50
              w-full min-w-[160px]
              overflow-hidden rounded-xl
              border border-gray-100
              bg-white p-1.5
              shadow-xl shadow-gray-200/70
              ring-1 ring-black/[0.03]
              animate-in fade-in zoom-in-95 duration-100
            "
            role="listbox"
            aria-label={label}
          >
            <div className="max-h-60 overflow-y-auto">
              {options.map((option) => {
                const selected = String(value) === String(option.value);

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={`
                      flex w-full items-center justify-between
                      gap-3 rounded-lg px-3 py-2.5
                      text-left text-sm font-medium
                      transition-colors duration-150
                      ${
                        selected
                          ? "bg-indigo-50 text-indigo-600"
                          : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                      }
                    `}
                    role="option"
                    aria-selected={selected}
                  >
                    <span className="truncate">{option.label}</span>

                    {selected && (
                      <svg
                        className="h-4 w-4 shrink-0 text-indigo-500"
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
    </div>
  );
}
