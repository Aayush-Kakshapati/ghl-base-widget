import ReviewCard from "../../layout-settings/components/ReviewCard";
import ContentPreview from "./ContentPreview";

export default function GridPreview({ reviews = [], settings }) {
  return (
    <ContentPreview settings={settings}>
      <div className="ghl-rw-grid">
        {reviews.map((review, i) => (
          <ReviewCard
            key={review.id || i}
            review={review}
            settings={settings}
          />
        ))}
      </div>
    </ContentPreview>
  );
}
