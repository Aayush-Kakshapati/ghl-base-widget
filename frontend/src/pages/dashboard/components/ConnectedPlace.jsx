import {
  CheckCircle2,
  MapPin,
  MessageSquare,
  RefreshCw,
  Star,
} from "lucide-react";

import Badge from "../../../components/common/Badge";
import Button from "../../../components/common/Button";
import { formatRating } from "../../widget-layouts/utils/widgetTheme";

function ConnectedPlacePanel({
  place,
  onViewReviews,
  onSync,
  isSyncing,
  onDisconnect,
}) {
  const rating =
    place.rating == null
      ? "No rating"
      : `${formatRating(place.rating)} / 5`;

  return (
    <div className="bg-white">
      <div className="border-b border-gray-100 px-5 py-5 sm:px-7">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />

          <p className="text-xs font-bold uppercase tracking-[0.12em] text-gray-500">
            Connected place
          </p>

          <Badge variant="secondary" label="Connected" />
        </div>
      </div>

      <div className="p-5 sm:p-7">
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50/70 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              {place.thumbnailUrl && (
                <img
                  src={place.thumbnailUrl}
                  alt={place.title || "Place"}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="min-w-0 text-base font-bold tracking-[-0.02em] text-gray-900">
                    {place.title}
                  </h3>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                    <Star className="h-3 w-3 fill-current" />
                    {rating}
                  </span>

                  {place.category && (
                    <Badge variant="default" label={place.category} />
                  )}
                </div>

                <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-gray-500">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-gray-400" />

                  <span className="min-w-0">
                    {place.address || "Address unavailable"}
                  </span>
                </p>

                {place.ratingCount != null && (
                  <p className="mt-3 text-xs font-medium text-gray-400">
                    {place.ratingCount.toLocaleString()} reviews available
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                onClick={onViewReviews}
              >
                View reviews
              </Button>

              <Button
                variant="ghost"
                size="sm"
                leftIcon={
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
                  />
                }
                onClick={onSync}
                disabled={isSyncing}
              >
                {isSyncing ? "Syncing..." : "Sync"}
              </Button>

              <Button variant="danger" size="sm" onClick={onDisconnect} disabled={isSyncing}>
                Disconnect
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ConnectedPlacePanel;
