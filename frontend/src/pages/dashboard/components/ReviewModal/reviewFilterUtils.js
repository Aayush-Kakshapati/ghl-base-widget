// Pure helpers for searching / filtering the reviews list.
// Filtering is done client-side: the API already returns every review for the
// connected place in one response, so it's instant and needs no extra requests.

export const DEFAULT_FILTERS = {
  search: "",
  ratings: [], // e.g. [4, 5]; empty = any rating
  visibility: "all", // all | shown | hidden
};

export function filterReviews(reviews, filters) {
  const terms = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return reviews.filter((review) => {
    // Search: every word must appear in the reviewer's name or the review text.
    if (terms.length) {
      const haystack = `${review.name || ""} ${review.review || ""}`.toLowerCase();
      if (!terms.every((t) => haystack.includes(t))) return false;
    }

    // Rating
    if (
      filters.ratings.length &&
      !filters.ratings.includes(Math.round(Number(review.rating) || 0))
    ) {
      return false;
    }

    // Visibility
    if (filters.visibility === "shown" && review.show_review === false)
      return false;
    if (filters.visibility === "hidden" && review.show_review !== false)
      return false;

    return true;
  });
}

export function countActiveFilters(filters) {
  let n = 0;
  if (filters.search.trim()) n++;
  if (filters.ratings.length) n++;
  if (filters.visibility !== "all") n++;
  return n;
}
