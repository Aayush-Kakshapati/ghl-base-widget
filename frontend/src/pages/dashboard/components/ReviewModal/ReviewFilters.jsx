import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, Star, X } from "lucide-react";
import FilterDropdown from "./FilterDropdown";

import { DEFAULT_FILTERS, countActiveFilters } from "./reviewFilterUtils";

const RATINGS = [5, 4, 3, 2, 1];

const VISIBILITY_OPTIONS = [
  { value: "all", label: "Visibility" },
  { value: "shown", label: "Shown in widget" },
  { value: "hidden", label: "Hidden in widget" },
];

const inputClass =
  "h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 hover:border-gray-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden";

export default function ReviewFilters({ filters, onChange }) {
  const activeCount = countActiveFilters(filters);

  const [ratingOpen, setRatingOpen] = useState(false);
  const ratingRef = useRef(null);

  // Close rating dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (ratingRef.current && !ratingRef.current.contains(event.target)) {
        setRatingOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setRatingOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const set = (patch) => onChange({ ...filters, ...patch });

  const toggleRating = (value) => {
    const next = filters.ratings.includes(value)
      ? filters.ratings.filter((r) => r !== value)
      : [...filters.ratings, value].sort((a, b) => b - a);

    set({ ratings: next });
  };

  return (
    <div className="border-b border-gray-100 bg-gray-50/60 px-4 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

          <input
            id="review-search"
            type="search"
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder="Search reviewer or review"
            aria-label="Search reviews"
            className={`${inputClass} pl-9 pr-9`}
          />

          {filters.search && (
            <button
              type="button"
              onClick={() => set({ search: "" })}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 sm:flex sm:flex-wrap lg:flex-nowrap lg:shrink-0">
          {/* Rating Filter */}
          <div ref={ratingRef} className="relative min-w-0 sm:w-32">
            <button
              type="button"
              onClick={() => setRatingOpen((prev) => !prev)}
              aria-label="Filter by rating"
              aria-expanded={ratingOpen}
              aria-haspopup="true"
              className={`
              flex h-9 w-full min-w-0 items-center justify-between gap-2
              rounded-lg border bg-white px-2 sm:px-3 text-sm text-gray-700
              outline-none transition-all hover:border-gray-300
              focus-visible:ring-4 focus-visible:ring-indigo-50
              ${
                ratingOpen
                  ? "border-indigo-400 ring-4 ring-indigo-50"
                  : "border-gray-200"
              }
            `}
            >
              <span className="truncate">
                {filters.ratings.length
                  ? `Rating (${filters.ratings.length})`
                  : "Rating"}
              </span>

              <ChevronDown
                className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${
                  ratingOpen ? "rotate-180 text-indigo-500" : ""
                }`}
              />
            </button>

            {ratingOpen && (
              <div
                role="group"
                aria-label="Filter by rating"
                className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-gray-200 bg-white p-2 shadow-lg"
              >
                {RATINGS.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={filters.ratings.includes(value)}
                      onChange={() => toggleRating(value)}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />

                    <span>{value} stars</span>

                    <Star className="ml-auto h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  </label>
                ))}

                {filters.ratings.length > 0 && (
                  <button
                    type="button"
                    onClick={() => set({ ratings: [] })}
                    className="mt-1 w-full rounded-lg px-2 py-2 text-left text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    Clear rating
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Visibility Dropdown */}
          <div className="min-w-0 sm:w-40">
            <FilterDropdown
              value={filters.visibility}
              options={VISIBILITY_OPTIONS}
              onChange={(value) => set({ visibility: value })}
              label="Filter by widget visibility"
            />
          </div>

          {/* Clear All */}
          <button
            type="button"
            onClick={() => onChange(DEFAULT_FILTERS)}
            disabled={activeCount === 0}
            className="whitespace-nowrap rounded-lg border border-indigo-100 px-2 py-2 text-xs font-semibold text-indigo-500 hover:bg-indigo-100 hover:text-indigo-800 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent sm:self-center"
          >
            Clear ({activeCount})
          </button>
        </div>
      </div>
    </div>
  );
}
