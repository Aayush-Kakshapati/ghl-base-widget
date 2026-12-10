import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Search, MapPin, CircleAlert } from "lucide-react";

import { apiService } from "../../../services/api";
import { useSSO } from "../../../providers/sso/useSSO";
import { useToast } from "../../../providers/toast/useToast";
import { useCurrentConnectionQuery } from "../../../hooks/queries";

import Card from "../../../components/common/Card";
import Button from "../../../components/common/Button";
import Badge from "../../../components/common/Badge";
import Loader from "../../../components/common/Loader";
import IconButton from "../../../components/common/IconButton";
import ConfirmDialog from "../../../components/common/ConfirmDialog";

import ReviewsModal from "./ReviewModal/ReviewsModal";
import PlaceCard from "./PlaceCard";
import ConnectedPlacePanel from "./ConnectedPlace";

function SearchBox() {
  const { sso } = useSSO();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: connectedPlace, isLoading: isLoadingConnection } =
    useCurrentConnectionQuery({
      location_id: sso?.location_id,
    });

  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [searchMessage, setSearchMessage] = useState(null);

  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);

  const [showReviews, setShowReviews] = useState(false);

  const [reviewsState, setReviewsState] = useState({
    data: [],
    loading: false,
    error: null,
  });

  const invalidateConnection = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: ["currentConnection", sso?.location_id],
    });
  }, [queryClient, sso?.location_id]);

  const searchMutation = useMutation({
    mutationFn: apiService.searchPlaces,

    onSuccess: (results) => {
      setPlaces(results || []);

      setSearchMessage(
        results?.length
          ? null
          : {
              title: "No places found",
              message: "Try a different search term or place ID.",
            },
      );
    },

    onError: (error) => {
      setPlaces([]);
      setSearchMessage({
        title: "Search failed",
        message: error?.message || "Unable to search for places.",
      });
    },
  });

  const connectMutation = useMutation({
    mutationFn: apiService.connectPlace,

    onSuccess: (connection) => {
      invalidateConnection();

      const title = connection?.place?.title || "Place";

      toast(`${title} connected successfully`, "success");

      setPlaces([]);
      setQuery("");
      setSearchMessage(null);
    },
    onError: (error) => {
      setSearchMessage({
        title: "Couldn't connect this place",
        message: error?.message || "Unable to connect this place.",
      });


      toast(error?.message || "Unable to connect this place.", "error");
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: () => {
      if (!connectedPlace?.place_id) {
        throw new Error("No connected place found.");
      }

      return apiService.disconnectPlace(
        connectedPlace.place_id,
        sso?.location_id,
      );
    },

    onSuccess: () => {
      invalidateConnection();

      setShowDisconnectConfirm(false);
      setShowReviews(false);

      setReviewsState({
        data: [],
        loading: false,
        error: null,
      });

      setQuery("");
      setPlaces([]);
      setSearchMessage(null);

      toast(
        "Place disconnected. Its reviews and widget settings were removed.",
        "success",
      );
    },

    onError: (error) => {
      toast(error?.message || "Unable to disconnect this place.", "error");
    },
  });

  const fetchReviewsMutation = useMutation({
    mutationFn: (placeId) => apiService.getReviews(placeId, sso?.location_id),
  });

  const syncMutation = useMutation({
    mutationFn: (placeId) =>
      apiService.refreshReviews(placeId, sso?.location_id),

    onSuccess: (result) => {
      // The API returns { place, reviews } — keep only the reviews array.
      setReviewsState({
        data: result?.reviews || [],
        loading: false,
        error: null,
      });

      toast(
        `Reviews synced for ${connectedPlace?.title || "the connected place"}`,
        "success",
      );
    },

    onError: (error) => {
      toast(error?.message || "Unable to sync reviews.", "error");
    },
  });

  // Show / hide a single review in the public widget.
  // The review stays in the DB; only its `show_review` flag changes.
  const visibilityMutation = useMutation({
    mutationFn: ({ reviewId, showReview }) =>
      apiService.updateReviewVisibility(
        connectedPlace.place_id,
        reviewId,
        showReview,
        sso?.location_id,
      ),

    onSuccess: (result, { reviewId }) => {
      setReviewsState((prev) => ({
        ...prev,
        data: prev.data.map((r) =>
          r.id === reviewId ? { ...r, show_review: result.show_review } : r,
        ),
      }));
    },

    onError: (error) => {
      toast(error?.message || "Unable to update review visibility.", "error");
    },
  });

  // Returns a promise so ReviewItem can show its "Updating..." state.
  async function handleToggleVisibility(review) {
    if (!connectedPlace?.place_id) return;

    try {
      await visibilityMutation.mutateAsync({
        reviewId: review.id,
        showReview: !review.show_review,
      });
    } catch {
      // Error toast is handled in onError.
    }
  }

  function handleQueryChange(event) {
    const value = cleanGoogleMapsUrl(event.target.value);

    setQuery(value);

    if (!value.trim()) {
      setPlaces([]);
      setSearchMessage(null);
      searchMutation.reset();
    }
  }

  function handleClear() {
    setQuery("");
    setPlaces([]);
    setSearchMessage(null);

    searchMutation.reset();
  }

  function handleSearch(event) {
    event.preventDefault();

    if (connectMutation.isPending || searchMutation.isPending) {
      return;
    }

    const value = query.trim();

    if (!value) {
      setPlaces([]);
      setSearchMessage(null);
      return;
    }

    if (connectedPlace) {
      setSearchMessage({
        title: "A place is already connected",
        message: "Disconnect the current place before searching for another.",
      });
      return;
    }

    setSearchMessage(null);

    searchMutation.mutate(value);
  }

  function handleConnect(place) {
    if (connectMutation.isPending) {
      return;
    }

    if (connectedPlace) {
      toast(
        "Disconnect the current place before connecting another place.",
        "error",
      );

      return;
    }

    connectMutation.mutate({
      ...place,
      location: sso?.location_id,
    });
  }

  function handleViewReviews() {
    if (!connectedPlace?.place_id) {
      return;
    }

    setShowReviews(true);

    setReviewsState({
      data: [],
      loading: true,
      error: null,
    });

    fetchReviewsMutation.mutate(connectedPlace.place_id, {
      onSuccess: (result) => {
        setReviewsState({
          data: result?.reviews || [],
          loading: false,
          error: null,
        });
      },

      onError: (error) => {
        setReviewsState({
          data: [],
          loading: false,
          error: error?.message || "Unable to load reviews.",
        });
      },
    });
  }

  function handleSync() {
    if (!connectedPlace?.place_id) {
      return;
    }

    syncMutation.mutate(connectedPlace.place_id);
  }

  const hasConnection = Boolean(connectedPlace);

  function cleanGoogleMapsUrl(value) {
    const match = value.match(
      /(https:\/\/www\.google\.com\/maps\/place\/[^/]+\/@-?\d+\.\d+,-?\d+\.\d+,[\d.]+z)/,
    );

    return match ? match[1] : value;
  }

  return (
    <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-0 shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
      {isLoadingConnection ? (
        <div className="p-7">
          <Loader message="Checking connection..." />
        </div>
      ) : hasConnection ? (
        <ConnectedPlacePanel
          place={connectedPlace}
          onViewReviews={handleViewReviews}
          onSync={handleSync}
          isSyncing={syncMutation.isPending}
          onDisconnect={() => setShowDisconnectConfirm(true)}
        />
      ) : (
        <div className="relative overflow-hidden bg-gradient-to-br from-white via-white to-indigo-50/50 p-5 sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-100/40 blur-3xl" />

          <div className="relative flex flex-col gap-7">
            <div className="max-w-2xl">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-950 text-white shadow-lg shadow-gray-900/10">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>

              <h2 className="text-xl font-bold tracking-[-0.025em] text-gray-950 sm:text-2xl">
                Connect a Google place
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
                Search by place name, Place ID, or Google Maps URL to connect a
                location and manage its reviews.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-gray-400" />

                <input
                  id="place-search"
                  type="text"
                  value={query}
                  onChange={handleQueryChange}
                  disabled={connectMutation.isPending}
                  placeholder="e.g. Acme Dental or a Google Maps URL"
                  className="h-12 w-full rounded-xl border border-gray-200 bg-white py-2 pl-11 pr-11 text-sm font-medium text-gray-900 shadow-sm outline-none transition-all placeholder:font-normal placeholder:text-gray-400 hover:border-gray-300 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />

                {query && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2">
                    <IconButton
                      ariaLabel="Clear search"
                      shape="circle"
                      onClick={handleClear}
                      disabled={
                        searchMutation.isPending || connectMutation.isPending
                      }
                      className="h-8 w-8"
                    >
                      <X className="h-4 w-4" />
                    </IconButton>
                  </span>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                className="h-12 px-7 shadow-sm"
                disabled={
                  searchMutation.isPending ||
                  connectMutation.isPending ||
                  !query.trim()
                }
              >
                {searchMutation.isPending ? "Searching..." : "Search"}
              </Button>
            </form>

            {searchMessage && (
              <div
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-900 shadow-sm"
                role="alert"
              >
                <CircleAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{searchMessage.title}</p>
                  <p className="mt-1 text-sm leading-5 text-red-800">
                    {searchMessage.message}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!hasConnection && places.length > 0 && (
        <div className="border-t border-gray-100 bg-gray-50/60 p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold tracking-[-0.01em] text-gray-800">
                Search results
              </p>

              <p className="mt-0.5 text-xs text-gray-400">
                Select the place you want to connect.
              </p>
            </div>

            <Badge
              variant="default"
              label={`${places.length} ${
                places.length === 1 ? "place" : "places"
              }`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {places.map((place) => (
              <PlaceCard
                key={place.cid}
                place={place}
                onConnect={handleConnect}
                isDisabled={connectMutation.isPending}
                isConnecting={
                  connectMutation.isPending &&
                  connectMutation.variables?.cid === place.cid
                }
              />
            ))}
          </div>
        </div>
      )}

      <ReviewsModal
        open={showReviews}
        place={connectedPlace}
        reviews={reviewsState.data}
        isLoading={reviewsState.loading}
        error={reviewsState.error}
        isRefreshing={syncMutation.isPending}
        onRefresh={connectedPlace ? handleSync : undefined}
        onToggleVisibility={handleToggleVisibility}
        onClose={() => setShowReviews(false)}
      />

      <ConfirmDialog
        open={showDisconnectConfirm}
        title="Disconnect this place?"
        message={`This will permanently remove ${
          connectedPlace?.title || "the current place"
        } and its stored reviews. You can search for and connect another place afterward.`}
        confirmText="Disconnect"
        cancelText="Cancel"
        isProcessing={disconnectMutation.isPending}
        onConfirm={() => disconnectMutation.mutate()}
        onCancel={() => setShowDisconnectConfirm(false)}
      />
    </Card>
  );
}

export default SearchBox;
