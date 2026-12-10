
import ReviewCard from "../../layout-settings/components/ReviewCard";
import ContentPreview from "./ContentPreview";

export default function ListPreview({ reviews = [], settings }) {
  return (
    <ContentPreview settings={settings}>
      <div className="ghl-rw-list">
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