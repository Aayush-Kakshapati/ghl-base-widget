import { useEffect, useMemo, useState } from "react";
import { Star, X, RefreshCw } from "lucide-react";

import Badge from "../../../../components/common/Badge";
import Loader from "../../../../components/common/Loader";
import AlertBox from "../../../../components/common/AlertBox";

import ReviewItem from "./ReviewItem";
import ReviewFilters from "./ReviewFilters";
import { DEFAULT_FILTERS, filterReviews } from "./reviewFilterUtils";

export default function ReviewsModal({
  open,
  place,
  reviews = [],
  isLoading = false,
  error = null,
  isRefreshing = false,
  onRefresh,
  onClose,
  onToggleVisibility,
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  // Reset filters whenever the modal opens.
  useEffect(() => {
    if (open) {
      setFilters({
        ...DEFAULT_FILTERS,
        ratings: [],
      });
    }
  }, [open]);

  const filtered = useMemo(
    () => filterReviews(reviews, filters),
    [reviews, filters],
  );

  const shownCount = useMemo(
    () => reviews.filter((r) => r.show_review).length,
    [reviews],
  );

  if (!open) return null;

  const hasReviews = reviews.length > 0;
  const isFiltering = filtered.length !== reviews.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-2 backdrop-blur-sm sm:p-5"
      role="presentation"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close reviews modal"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reviews-modal-title"
        className="relative flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_32px_100px_rgba(15,23,42,0.3)] sm:max-h-[90vh] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-slate-100 bg-white px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-500 ring-4 ring-indigo-50" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">
                  Customer feedback
                </span>
              </div>

              <h2
                id="reviews-modal-title"
                className="truncate text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
              >
                {place?.title || "Reviews"}
              </h2>

              {place?.address && (
                <p className="mt-1.5 truncate text-xs text-slate-500 sm:text-sm">
                  {place.address}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Badge
                variant="default"
                label={
                  isFiltering
                    ? `${filtered.length} of ${reviews.length}`
                    : `${reviews.length} loaded`
                }
              />

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {hasReviews && !isLoading && !error && (
            <div className="mt-5 flex flex-wrap gap-2">
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="font-semibold text-emerald-800">
                  {shownCount}
                </span>
                <span className="text-emerald-700">shown on your widget</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                <span className="font-semibold text-slate-700">
                  {reviews.length - shownCount}
                </span>
                <span className="text-slate-500">hidden</span>
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        {hasReviews && !isLoading && !error && (
          <ReviewFilters filters={filters} onChange={setFilters} />
        )}

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/80 px-4 sm:px-7">
          <div className="mx-auto max-w-4xl">
            {isLoading ? (
              <div className="flex min-h-[260px] items-center justify-center">
                <Loader message="Loading reviews..." />
              </div>
            ) : error ? (
              <div className="py-5">
                <AlertBox
                  type="error"
                  title="Reviews"
                  message={
                    typeof error === "string" ? error : JSON.stringify(error)
                  }
                />
              </div>
            ) : filtered.length > 0 ? (
              <div className="space-y-3.5 py-4 sm:space-y-4 sm:py-6">
                {filtered.map((review) => (
                  <ReviewItem
                    key={review.id}
                    review={review}
                    onToggleVisibility={onToggleVisibility}
                  />
                ))}
              </div>
            ) : hasReviews ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
                  <Star className="h-4 w-4" />
                </div>

                <p className="text-sm font-semibold text-slate-900">
                  No reviews match your filters
                </p>

                <p className="mt-1.5 text-xs text-slate-500">
                  Try changing your search or filter criteria.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setFilters({
                      ...DEFAULT_FILTERS,
                      ratings: [],
                    })
                  }
                  className="mt-4 rounded-lg px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 hover:text-indigo-900 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-amber-400 shadow-sm">
                  <Star className="h-5 w-5" />
                </div>

                <p className="text-base font-semibold text-slate-900">
                  No reviews yet
                </p>

                <p className="mt-1.5 max-w-xs text-sm leading-6 text-slate-500">
                  Try syncing this connection to fetch the latest reviews.
                </p>

                {onRefresh && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${
                        isRefreshing ? "animate-spin" : ""
                      }`}
                    />
                    {isRefreshing ? "Syncing..." : "Sync reviews"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-100"
          >
            Close
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              {isRefreshing ? "Syncing..." : "Sync reviews"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
