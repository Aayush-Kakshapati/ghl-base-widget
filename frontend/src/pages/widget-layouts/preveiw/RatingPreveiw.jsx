import StarRating from "../../layout-settings/components/StarRating";
import ContentPreview from "./ContentPreview";

export default function RatingPreview({ reviews = [], settings = {}, place }) {
  const average = Number(place?.rating) || 0;

  let count =
    place?.rating_count != null && place.rating_count !== ""
      ? Number(place.rating_count)
      : reviews.length;

  if (count >= 1000) {
    count = (count / 1000).toFixed(2) + "k";
  }
  return (
    <ContentPreview settings={settings}>
      <div className="ghl-rw-rating-static">
        <div className="ghl-rw-rating-column">
          <span className="ghl-rw-heading">Ratings ({average})</span>
          <StarRating value={average} />
        </div>

        <span className="ghl-rw-divider" />

        <div className="ghl-rw-review-column">
          <span className="ghl-rw-heading">Reviews</span>
          <span className="ghl-rw-rating-count">{count}</span>
        </div>
      </div>
    </ContentPreview>
  );
}
