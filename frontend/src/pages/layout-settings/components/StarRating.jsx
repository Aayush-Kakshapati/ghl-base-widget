import { Star } from "lucide-react";
import {
  getStarEmptyColor,
  getStarGap,
  getStarSize,
} from "../../widget-layouts/utils/styleUtils";

/* size, colour, empty colour, spacing */
export default function StarRating({
  value = 0,
  settings = {},
  sizeOffset = 0,
  className = "",
  single = false,
}) {
  const filled = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  const size = getStarSize(settings, sizeOffset);
  const starColor = settings.star_color || "#FFBB29";
  const emptyColor = getStarEmptyColor(settings);

  return (
    <div
      className={`ghl-rw-stars inline-flex items-center ${className}`}
      style={{ gap: getStarGap(settings) }}
      role="img"
      aria-label={single ? "Star rating" : `${filled} out of 5 stars`}
    >
      {(single ? [0] : [0, 1, 2, 3, 4]).map((i) => (
        <Star
          key={i}
          className={`ghl-rw-star${i < filled ? " is-on" : ""}`}
          aria-hidden="true"
          style={{
            width: size,
            height: size,
            flexShrink: 0,
            fill: i < filled ? starColor : "transparent",
            color: i < filled ? starColor : emptyColor,
            transition: "width 150ms ease, height 150ms ease",
          }}
        />
      ))}
    </div>
  );
}
