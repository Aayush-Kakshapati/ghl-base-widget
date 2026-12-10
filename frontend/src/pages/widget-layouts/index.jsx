import { useEffect, useMemo, useState } from "react";

import Card from "../../components/common/Card";
import Header from "../../components/common/Header";
import Loader from "../../components/common/Loader";
import { SquarePen } from "lucide-react";
import { useToast } from "../../providers/toast/useToast";
import { useSSO } from "../../providers/sso/useSSO";
import { useCurrentConnectionQuery } from "../../hooks/queries";
import { apiService } from "../../services/api";

import WidgetPreview from "./preveiw/WidgetPreview";
import { placeholderReviews } from "./utils/placeholderReviews";
import LayoutSettings from "../layout-settings";

const LAYOUT_OPTIONS = [
  {
    id: "carousel",
    label: "Carousel",
    description:
      "Shotwcase customer reviews in a horizontally sliding carousel.",
  },
  {
    id: "list",
    label: "List",
    description:
      "Display customer reviews in a clean, vertically stacked list.",
  },
  {
    id: "grid",
    label: "Grid",
    description:
      "Show customer reviews in an organized, multi-column grid layout.",
  },
  {
    id: "floating",
    label: "Floating",
    description:
      "Display a floating widget that opens customer reviews in a pop-up panel.",
  },
  {
    id: "summary",
    label: "Summary",
    description: "Show customer reviews in a static and compact card overlay.",
  },
  {
    id: "rating",
    label: "Rating",
    description:
      "Display a static and compact badge highlighting your overall customer rating.",
  },
];

function LayoutIcon({ type }) {
  if (type === "grid") {
    return (
      <div className="grid grid-cols-2 gap-1">
        {[1, 2, 3, 4].map((item) => (
          <span key={item} className="h-2.5 w-2.5 rounded-[2px] bg-current" />
        ))}
      </div>
    );
  }

  if (type === "carousel") {
    return (
      <div className="flex items-center gap-1">
        <span className="h-3 w-1.5 rounded-sm bg-current opacity-40" />
        <span className="h-4 w-7 rounded-sm bg-current" />
        <span className="h-3 w-1.5 rounded-sm bg-current opacity-40" />
      </div>
    );
  }

  if (type === "floating") {
    return (
      <div className="relative h-5 w-7">
        <span className="absolute bottom-0 right-0 h-4 w-5 rounded-md bg-current" />
        <span className="absolute bottom-1 right-1 h-1 w-2 rounded-full bg-white/70" />
      </div>
    );
  }

  if (type === "summary" || type === "rating") {
    return (
      <div className="space-y-1">
        <span className="block h-1.5 w-7 rounded-full bg-current" />
        <span className="block h-1.5 w-5 rounded-full bg-current opacity-50" />
        <span className="block h-1.5 w-6 rounded-full bg-current opacity-50" />
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <span className="block h-1.5 w-7 rounded-full bg-current" />
      <span className="block h-1.5 w-5 rounded-full bg-current opacity-50" />
      <span className="block h-1.5 w-6 rounded-full bg-current opacity-50" />
    </div>
  );
}

export default function WidgetLayouts() {
  const [settingsByType, setSettingsByType] = useState(null);
  const [selectedDisplayType, setSelectedDisplayType] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const { sso } = useSSO();
  const { toast } = useToast();

  const { data: connectedPlace } = useCurrentConnectionQuery({
    location_id: sso?.location_id,
  });

  const [previewReviews, setPreviewReviews] = useState(placeholderReviews);

  useEffect(() => {
    if (!sso?.location_id) return;

    let active = true;

    Promise.all(
      LAYOUT_OPTIONS.map(async ({ id }) => [
        id,
        await apiService.getWidgetSettings(sso.location_id, id),
      ]),
    )
      .then((result) => {
        if (active) {
          const settings = Object.fromEntries(result);
          setSettingsByType(settings);
          setSelectedDisplayType(
            settings.carousel?.id
              ? "carousel"
              : LAYOUT_OPTIONS.find((item) => settings[item.id]?.id)?.id ||
                  "carousel",
          );
        }
      })
      .catch(() => {
        if (active) {
          toast("Failed to load widget settings", "error");
        }
      });

    return () => {
      active = false;
    };
  }, [sso?.location_id, toast]);

  useEffect(() => {
    if (!connectedPlace?.place_id) return;

    let active = true;

    apiService
      .getReviews(connectedPlace.place_id, sso?.location_id)
      .then((result) => {
        if (active) {
          setPreviewReviews(
            (result?.reviews || []).filter(
              (review) => review.show_review !== false,
            ),
          );
        }
      })
      .catch(() => {
        // Keep placeholder reviews.
      });

    return () => {
      active = false;
    };
  }, [connectedPlace?.place_id, sso?.location_id]);

  const handleSelect = (id) => {
    setSelectedDisplayType(id);
    setIsEditing(true);
  };

  const handleEditButton = () => {
    setIsEditing(true);
  };

  const handleBack = () => {
    setIsEditing(false);

    // Refresh settings after returning from customization.
    if (!sso?.location_id) return;

    Promise.all(
      LAYOUT_OPTIONS.map(async ({ id }) => [
        id,
        await apiService.getWidgetSettings(sso.location_id, id),
      ]),
    )
      .then((result) => {
        setSettingsByType(Object.fromEntries(result));
      })
      .catch(() => {
        toast("Failed to refresh widget settings", "error");
      });
  };

  const previewSample = useMemo(
    () => previewReviews.slice(0, 4),
    [previewReviews],
  );

  if (!settingsByType) {
    return (
      <div className="flex min-h-[420px] items-center justify-center p-6">
        <Loader message="Loading widget settings..." />
      </div>
    );
  }

  // Replace WidgetLayouts content with LayoutSettings.
  if (isEditing) {
    return (
      <LayoutSettings
        displayType={selectedDisplayType}
        canDeleteSettings={
          Object.values(settingsByType).filter((setting) => setting?.id)
            .length > 1
        }
        onSettingsSaved={(setting) => {
          setSettingsByType((current) => ({
            ...current,
            [setting.display_type]: setting,
          }));
        }}
        onBack={handleBack}
        onSettingsDeleted={handleBack}
      />
    );
  }

  return (
    <div>
      <Header
        title="Widget Layout"
        description={
          <>
            Choose how your reviews will appear on your website. Each option
            below is a live preview using{" "}
            {connectedPlace
              ? "your connected place's reviews."
              : "sample reviews."}
          </>
        }
      />

      {/* Layout Cards */}
      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
        {LAYOUT_OPTIONS.map((item) => {
          const isSelected = selectedDisplayType === item.id;
          const itemSettings = settingsByType[item.id];
          const hasSavedSettings = Boolean(itemSettings?.id);

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => handleSelect(item.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  handleSelect(item.id);
                }
              }}
              className="group text-left outline-none"
            >
              <Card
                className={`relative h-full overflow-hidden rounded-2xl p-0 transition-all duration-200 
                    ${
                      hasSavedSettings
                        ? "border-2 border-indigo-500 bg-white shadow-[0_8px_30px_rgba(79,70,229,0.10)]"
                        : "border border-gray-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-[0_8px_25px_rgba(15,23,42,0.07)]"
                    }
                  `}
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors `}
                    >
                      <LayoutIcon type={item.id} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex justify-start gap-3">
                            <h3 className="text-sm font-bold tracking-[-0.01em] text-gray-900">
                              {item.label}
                            </h3>

                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                hasSavedSettings
                                  ? "bg-indigo-50 text-indigo-600"
                                  : "bg-gray-100 text-gray-400"
                              }`}
                            >
                              {hasSavedSettings ? "Active" : "Inactive"}
                            </span>
                          </div>

                          <p className="mt-1 text-xs leading-5 text-gray-500">
                            {item.description}
                          </p>
                        </div>

                        {isSelected ? (
                          <div>
                            <SquarePen type="button" onClick={handleEditButton}>
                              Edit
                            </SquarePen>
                          </div>
                        ) : (
                          <div>
                            <SquarePen
                              type="button"
                              className={
                                "opacity-0 transition-opacity group-hover:opacity-100"
                              }
                              onClick={handleEditButton}
                            >
                              Edit
                            </SquarePen>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preview */}

                <div
                  className={`mx-4 mb-4 h-48 overflow-hidden rounded-xl border p-3 transition-colors sm:mx-5 sm:mb-5 ${
                    isSelected
                      ? "border-indigo-100 bg-indigo-50/30"
                      : "border-gray-100 bg-gray-50"
                  }`}
                >
                  <div className="ghl-rw-react-preview">
                    <div className="ghl-rw-react-preview-scale">
                      <WidgetPreview
                        displayType={item.id}
                        reviews={previewSample}
                        settings={{
                          ...(itemSettings || {}),
                          max_reviews: 4,
                          min_rating: 0,
                          show_reviews_with_text: false,
                          items_per_row: Math.min(
                            itemSettings?.items_per_row || 3,
                            3,
                          ),
                        }}
                        place={connectedPlace}
                      />
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
