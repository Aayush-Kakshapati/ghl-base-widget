import Button from "../../../components/common/Button";
import AccordionSection from "./accordion/AccordionSection";
import CustomCSS from "./CustomCSS";
import RangeField from "./RangeField";

import { floating_types, panel_types } from "./settingsUtils";

export default function Preference({
  settings,
  onUpdate,
  reviewCount,
  accordion,
}) {
  const availableReviewCount = Number(reviewCount);

  const maxAvailableReviews = Number.isFinite(availableReviewCount)
    ? Math.min(Math.max(availableReviewCount, 1), 100)
    : 100;

  const minAvailableReviews = Math.min(6, maxAvailableReviews);

  const maxReviews = Math.min(
    Math.max(settings.max_reviews ?? 12, minAvailableReviews),
    maxAvailableReviews,
  );
  const floatingPosition = settings.floating_position || "bottom-right";

  return (
    <>
      <AccordionSection
        id="preferences"
        open={accordion.isOpen("preferences")}
        onToggle={accordion.toggle}
        title="Preferences"
        description="Choose what reviews are displayed and how they behave"
        tone="indigo"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
        }
      >
        {/* Number of reviews */}
        <div>
          <RangeField
            label="Number of reviews shown"
            value={maxReviews}
            min={minAvailableReviews}
            max={maxAvailableReviews}
            onChange={(value) =>
              onUpdate({
                max_reviews: Math.min(
                  Math.max(value, minAvailableReviews),
                  maxAvailableReviews,
                ),
              })
            }
            suffix="reviews"
          />
        </div>

        {/* Floating Types */}
        {settings.display_type == "floating" && (
          <div>
            <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
              Floating Types
            </label>

            <div className="grid grid-cols-3 gap-2">
              {Object.entries(floating_types).map(([floating_type, label]) => (
                <Button
                  key={floating_type}
                  variant={
                    settings.floating_type === floating_type
                      ? "primary"
                      : "secondary"
                  }
                  size="sm"
                  onClick={() =>
                    onUpdate({
                      floating_type,
                    })
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}
        {/* Panel Types */}
        {settings.display_type == "floating" && (
          <div>
            <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
              Panel Types
            </label>

            <div className="grid grid-cols-2 gap-2">
              {Object.entries(panel_types).map(([panel_type, label]) => (
                <Button
                  key={panel_type}
                  variant={
                    settings.panel_type === panel_type ? "primary" : "secondary"
                  }
                  size="sm"
                  onClick={() =>
                    onUpdate({
                      panel_type,
                    })
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}
        {/* Grid/List */}
        {(settings.display_type === "grid" ||
          settings.display_type === "list") && (
          <>
            <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5">
              <div>
                <p className="text-[13px] font-semibold text-gray-800">
                  Enable custom height
                </p>

                <p className="mt-0.5 text-xs leading-5 text-gray-400">
                  Enable custom height for review container.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.enable_custom_height}
                onClick={() => {
                  const enabled = !settings.enable_custom_height;

                  onUpdate({
                    enable_custom_height: enabled,
                    viewport_height: enabled
                      ? (settings.viewport_height ?? 300)
                      : null,
                  });
                }}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  settings.enable_custom_height
                    ? "bg-indigo-600"
                    : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                    settings.enable_custom_height ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            {settings.enable_custom_height && (
              <div className="gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5">
                <label className="mb-2 block text-[13px] font-semibold tracking-[-0.01em] text-gray-800">
                  Set the height for the review container
                </label>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={200}
                    step={1}
                    value={settings.viewport_height ?? ""}
                    placeholder="Auto"
                    onChange={(event) => {
                      const rawValue = event.target.value;

                      if (rawValue === "") {
                        onUpdate({ viewport_height: null });
                        return;
                      }

                      const value = Number(rawValue);

                      onUpdate({
                        viewport_height: value,
                      });
                    }}
                    className="h-11 w-28 rounded-xl border border-gray-200 bg-gray-50/80 px-3.5 text-sm font-semibold text-gray-900"
                  />

                  <span className="text-xs font-medium text-gray-400">px</span>
                </div>

                <p className="mt-2 text-[11px] font-medium text-gray-400">
                  Enter a value between 300px and 500px. for the best view.
                </p>
              </div>
            )}
          </>
        )}
        {/* Carousel */}
        {settings.display_type === "carousel" && (
          <>
            <div>
              <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
                Items per view
              </label>

              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4].map((num) => (
                  <Button
                    key={num}
                    variant={
                      settings.items_per_row === num ? "primary" : "secondary"
                    }
                    size="sm"
                    onClick={() =>
                      onUpdate({
                        items_per_row: num,
                      })
                    }
                  >
                    {num}
                  </Button>
                ))}
              </div>
            </div>

            {/* Animation */}
            <div>
              <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
                Animation type
              </label>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Slide", value: "slide" },
                  { label: "Scroll", value: "scroll" },
                ].map((item) => (
                  <Button
                    key={item.value}
                    variant={
                      settings.animation_type === item.value
                        ? "primary"
                        : "secondary"
                    }
                    size="sm"
                    onClick={() =>
                      onUpdate({
                        animation_type: item.value,
                      })
                    }
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
                Animation speed
              </label>

              <div className="grid grid-cols-3 gap-2">
                {["slow", "normal", "fast"].map((speed) => (
                  <Button
                    key={speed}
                    variant={
                      settings.animation_speed === speed
                        ? "primary"
                        : "secondary"
                    }
                    size="sm"
                    onClick={() =>
                      onUpdate({
                        animation_speed: speed,
                      })
                    }
                  >
                    {speed.charAt(0).toUpperCase() + speed.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
          </>
        )}
        {/* Loading */}
        {["list", "grid"].includes(settings.display_type) && (
          <div>
            <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
              Load more behavior
            </label>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Scroll", value: "scroll" },
                { label: "View more", value: "view-more" },
              ].map((item) => (
                <Button
                  key={item.value}
                  variant={
                    settings.loading_choice === item.value
                      ? "primary"
                      : "secondary"
                  }
                  size="sm"
                  onClick={() => onUpdate({ loading_choice: item.value })}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Toggle */}
        <>
          {["list", "grid", "carousel"].includes(settings.display_type) && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5">
              <div>
                <p className="text-[13px] font-semibold text-gray-800">
                  Show Place Header
                </p>

                <p className="mt-0.5 text-xs leading-5 text-gray-400">
                  Choose to show the header in the reviews.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.enable_header}
                onClick={() => {
                  const disabled = !settings.enable_header;

                  onUpdate({
                    enable_header: disabled,
                  });
                }}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  settings.enable_header ? "bg-indigo-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                    settings.enable_header ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
          )}

          {settings.display_type != "rating" &&
            settings.enable_header == true && (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5">
                <div>
                  <p className="text-[13px] font-semibold text-gray-800">
                    Show Place Image
                  </p>

                  <p className="mt-0.5 text-xs leading-5 text-gray-400">
                    Choose to show the image in the header.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.enable_thumbnail}
                  onClick={() => {
                    const disabled = !settings.enable_thumbnail;

                    onUpdate({
                      enable_thumbnail: disabled,
                    });
                  }}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    settings.enable_thumbnail ? "bg-indigo-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                      settings.enable_thumbnail ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>
            )}
        </>
        {/* Minimum rating */}
        <div>
          <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
            Minimum rating
          </label>

          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((rating) => (
              <Button
                key={rating}
                variant={
                  settings.min_rating === rating ? "primary" : "secondary"
                }
                size="sm"
                onClick={() =>
                  onUpdate({
                    min_rating: rating,
                  })
                }
              >
                {rating}★
              </Button>
            ))}
          </div>
        </div>
        {/* Reviews with text */}
        <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5">
          <div>
            <p className="text-[13px] font-semibold text-gray-800">
              Reviews with text
            </p>

            <p className="mt-0.5 text-xs leading-5 text-gray-400">
              Only show reviews that contain written content.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.show_reviews_with_text}
            onClick={() =>
              onUpdate({
                show_reviews_with_text: !settings.show_reviews_with_text,
              })
            }
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              settings.show_reviews_with_text ? "bg-indigo-600" : "bg-gray-300"
            }`}
          >
            <span
              className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${
                settings.show_reviews_with_text ? "left-6" : "left-1"
              }`}
            />
          </button>
        </div>
        {/* Position */}
        {settings.display_type == "floating" && (
          <div>
            <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
              Widget Position
            </label>

            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  label: "Top left",
                  value: "top-left",
                },
                {
                  label: "Top right",
                  value: "top-right",
                },
                {
                  label: "Bottom left",
                  value: "bottom-left",
                },
                {
                  label: "Bottom right",
                  value: "bottom-right",
                },
              ].map((pos) => (
                <Button
                  key={pos.value}
                  variant={
                    floatingPosition === pos.value ? "primary" : "secondary"
                  }
                  size="sm"
                  onClick={() =>
                    onUpdate({
                      floating_position: pos.value,
                    })
                  }
                >
                  {pos.label}
                </Button>
              ))}
            </div>
            {/* Position offsets */}
            <div className="mt-4">
              <p className="mb-1 text-[13px] font-semibold text-gray-800">
                Position margins
              </p>
              <p className="mb-3 text-xs text-gray-400">
                Values are in pixels (px).
              </p>
              <div className="grid grid-cols-2 gap-3">
                {floatingPosition.split("-").map((position) => {
                  const margin = Number(settings[`margin_${position}`] ?? 0);
                  const value = Number.isFinite(margin)
                    ? Math.min(Math.max(Math.round(margin), 0), 100)
                    : 0;

                  return (
                    <label
                      key={position}
                      htmlFor={`margin_${position}`}
                      className="space-y-2 text-xs font-medium text-gray-700"
                    >
                      {position.charAt(0).toUpperCase() + position.slice(1)}
                      <input
                        id={`margin_${position}`}
                        name={`margin_${position}`}
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={value}
                        onChange={(event) => {
                          const rawValue = event.target.value;
                          const nextValue =
                            rawValue === ""
                              ? ""
                              : Math.min(
                                  Math.max(Math.round(Number(rawValue)), 0),
                                  100,
                                );
                          onUpdate({ [`margin_${position}`]: nextValue });
                        }}
                        onBlur={(event) => {
                          if (event.target.value === "") {
                            onUpdate({ [`margin_${position}`]: 0 });
                          }
                        }}
                        className="block h-10 w-full rounded-md border border-gray-300 bg-gray-50 px-3 text-sm text-gray-900 focus:border-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-200"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </AccordionSection>

      <AccordionSection
        id="custom-css"
        open={accordion.isOpen("custom-css")}
        onToggle={accordion.toggle}
        title="Custom CSS"
        description="Add your own styles to the widget"
        tone="slate"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
          </svg>
        }
      >
        <CustomCSS
          value={settings.custom_css}
          onChange={(css) => onUpdate({ custom_css: css })}
        />
      </AccordionSection>
    </>
  );
}
