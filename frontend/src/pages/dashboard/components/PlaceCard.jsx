import { MapPin, Star } from "lucide-react";
import Card from "../../../components/common/Card";
import Button from "../../../components/common/Button";
import { formatRating } from "../../widget-layouts/utils/widgetTheme";

function PlaceCard({ place, onConnect, isConnecting, isDisabled }) {
  const rating =
    place.rating == null
      ? "No rating"
      : `${formatRating(place.rating)} / 5`;

  return (
    <Card className="group flex h-full flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-[0_8px_25px_rgba(15,23,42,0.07)]">
      <div>
        {place.thumbnailUrl && (
          <img
            src={place.thumbnailUrl}
            alt={place.title || "Place"}
            className="mb-4 h-40 w-full rounded-xl object-cover"
          />
        )}

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold tracking-[-0.01em] text-gray-900">
              {place.title}
            </h3>

            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              {rating}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-gray-50 p-3">
          <p className="flex items-start gap-2 text-xs leading-5 text-gray-500">
            <MapPin
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400"
              aria-hidden="true"
            />

            <span className="min-w-0 line-clamp-2">
              {place.address || "Address unavailable"}
            </span>
          </p>
        </div>

        <p className="mt-3 text-[11px] font-semibold text-gray-400">
          {place.ratingCount == null
            ? "No reviews"
            : `${place.ratingCount.toLocaleString()} reviews`}
        </p>
      </div>

      <Button
        variant="primary"
        className="mt-5 w-full"
        onClick={() => onConnect(place)}
        disabled={isDisabled}
      >
        {isConnecting ? "Connecting..." : "Connect place"}
      </Button>
    </Card>
  );
}

export default PlaceCard;
