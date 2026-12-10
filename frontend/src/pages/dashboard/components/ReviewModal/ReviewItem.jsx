import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import StarRating from "../../../layout-settings/components/StarRating";

const REVIEW_PREVIEW_LENGTH = 200;

function ReviewText({ text }) {
  const [expanded, setExpanded] = useState(false);

  // if (!text) {
  //   return (
  //     <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3.5 py-3 text-sm italic text-slate-400">
  //       No written review provided.
  //     </p>
  //   );
  // }

  const needsExpansion = text.length > REVIEW_PREVIEW_LENGTH;

  const displayedText =
    needsExpansion && !expanded
      ? `${text.slice(0, REVIEW_PREVIEW_LENGTH).trimEnd()}...`
      : text;

  return (
    <div>
      <p className="whitespace-pre-line break-words text-sm leading-6 text-slate-600">
        {displayedText}
      </p>

      {needsExpansion && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="mt-2 rounded-md text-xs font-semibold text-indigo-700 transition-colors hover:text-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

function ReviewItem({ review, onToggleVisibility }) {
  const isVisible = Boolean(review.show_review);

  const handleToggle = async () => {
    if (!onToggleVisibility) return;

    onToggleVisibility(review);
  };

  return (
    <article
      className={`rounded-2xl border p-4 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all duration-200 sm:p-5 ${
        isVisible
          ? "border-slate-200 bg-white hover:border-indigo-200 hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)]"
          : "border-slate-200 bg-slate-100/70"
      }`}
    >
      {/* Reviewer information + rating */}
      <div className="flex flex-col sm:flex-row justify-between gap-3 ">
        <div className="flex min-w-0 items-center gap-2.5">
          {review.thumbnail ? (
            <img
              src={review.thumbnail}
              alt=""
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 ring-2 ring-white shadow-sm">
              {(review.name || "?").charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex  min-w-0 items-center gap-2">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {review.name || "Anonymous"}
              </h3>

              {!isVisible && (
                <span className="shrink-0 rounded-full border border-rose-200 bg-rose-50 text-rose-700 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide">
                  Hidden
                </span>
              )}
            </div>

            <p className="mt-0.5 text-[11px] text-slate-500">
              {review.date || "Date unavailable"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="sm:block">
            <StarRating
              value={review.rating}
              className="mb-1.5 shrink-0 {classname}"
            />{" "}
          </div>

          <button
            type="button"
            onClick={handleToggle}
            disabled={!onToggleVisibility}
            aria-label={
              isVisible ? "Hide review in widget" : "Show review in widget"
            }
            className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isVisible
                ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 "
            }`}
          >
            {isVisible ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Show
              </>
            )}
          </button>
        </div>
      </div>

      {/* Review content */}
      {review.review && (
        <div className="mt-4 border-t border-slate-100 pt-4 sm:mt-5 sm:pt-5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Customer review
          </p>

          <ReviewText text={review.review} />
        </div>
      )}
    </article>
  );
}

export default ReviewItem;
