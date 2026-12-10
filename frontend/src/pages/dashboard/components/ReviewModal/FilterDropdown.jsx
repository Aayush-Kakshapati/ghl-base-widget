import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function FilterDropdown({
  value,
  options,
  onChange,
  label = "Select filter",
}) {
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
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={dropdownRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`
          flex h-9 w-full items-center justify-between gap-2
          rounded-lg border bg-white px-3 text-sm text-gray-700
          outline-none transition-all
          hover:border-gray-300
          ${
            open ? "border-indigo-400 ring-4 ring-indigo-50" : "border-gray-200"
          }
        `}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        <span className="truncate">
          {selectedOption?.label ?? String(value ?? "")}
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180 text-indigo-500" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="
            absolute right-0 top-[calc(100%+6px)] z-50
            w-full min-w-[160px] overflow-hidden
            rounded-xl border border-gray-100
            bg-white p-1.5 shadow-xl shadow-gray-200/70
            ring-1 ring-black/[0.03]
            animate-in fade-in zoom-in-95 duration-100
          "
        >
          {options.map((option) => {
            const selected = String(value) === String(option.value);

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`
                  flex w-full items-center justify-between gap-3
                  rounded-lg px-3 py-2.5 text-left
                  text-sm font-medium transition-colors
                  ${
                    selected
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                  }
                `}
              >
                <span className="truncate">{option.label}</span>

                {selected && (
                  <Check className="h-4 w-4 shrink-0 text-indigo-500" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
