import InputColor from "../../../components/common/Input/InputColor";
import Button from "../../../components/common/Button";
import RangeField from "./RangeField";
import AccordionSection from "./accordion/AccordionSection";
import ComponentStyles from "./ComponentStyles";

export default function Customization({ settings, onUpdate, accordion }) {
  const sectionProps = (id) => ({
    id,
    open: accordion.isOpen(id),
    onToggle: accordion.toggle,
  });

  const isListOrGrid = ["list", "grid"].includes(settings.display_type);
  const reviewTextDisplay = settings.review_text_display || "scroll";

  return (
    <>
      {/* Colors */}
      <AccordionSection
        {...sectionProps("colors")}
        title="Colors"
        description="Match the widget to your brand"
        tone="violet"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="12" r="8.5" />
            <path d="M8.5 15.5a2 2 0 1 0 4 0c0-1.2-.8-1.8-2-2.4-1.3-.7-2-1.3-2-2.6a2 2 0 0 1 4 0" />
          </svg>
        }
      >
        <InputColor
          label="Background"
          ariaLabel="Background color"
          value={settings.background_color}
          onChange={(value) =>
            onUpdate({
              background_color: value,
            })
          }
        />

        <InputColor
          label="Text"
          ariaLabel="Text color"
          value={settings.text_color}
          onChange={(value) =>
            onUpdate({
              text_color: value,
            })
          }
        />

        <InputColor
          label="Border"
          ariaLabel="Border color"
          value={settings.border_color}
          onChange={(value) =>
            onUpdate({
              border_color: value,
            })
          }
        />
      </AccordionSection>

      <AccordionSection
        {...sectionProps("item-height")}
        title="Item height"
        description="Choose how card height is determined"
        tone="amber"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4" />
          </svg>
        }
      >
        <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5">
          <div>
            <p className="text-[13px] font-semibold text-gray-800">
              Fixed Review Height
            </p>
            <p className="mt-0.5 text-xs leading-5 text-gray-400">
              Use the same fixed height for every review.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(settings.fixed_item_height)}
            onClick={() =>
              onUpdate({ fixed_item_height: !settings.fixed_item_height })
            }
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${settings.fixed_item_height ? "bg-indigo-600" : "bg-gray-300"}`}
          >
            <span
              className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition ${settings.fixed_item_height ? "left-6" : "left-1"}`}
            />
          </button>
        </div>
      </AccordionSection>

      {isListOrGrid && (
        <AccordionSection
          {...sectionProps("list-grid")}
          title="List/Grid content"
          description="Control how additional items are revealed"
          tone="emerald"
          icon={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M5 6h14M5 12h14M5 18h14" />
              <circle cx="8" cy="6" r="1" fill="currentColor" />
              <circle cx="16" cy="12" r="1" fill="currentColor" />
              <circle cx="10" cy="18" r="1" fill="currentColor" />
            </svg>
          }
        >
          <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
            Content Display
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Scroll", value: "scroll" },
              { label: "View More", value: "view-more" },
            ].map((item) => (
              <Button
                key={item.value}
                variant={
                  (settings.loading_choice || "scroll") === item.value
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
        </AccordionSection>
      )}

      <AccordionSection
        {...sectionProps("review-card")}
        title="Review card"
        description="Control how review text is displayed"
        tone="rose"
        icon={
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M5 5h14M12 5v14" />
          </svg>
        }
      >
        <div>
          <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
            Text Display
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Scroll", value: "scroll" },
              { label: "Read More", value: "read-more" },
              { label: "Truncate", value: "truncate" },
            ].map((item) => (
              <Button
                key={item.value}
                variant={
                  reviewTextDisplay === item.value ? "primary" : "secondary"
                }
                size="sm"
                onClick={() => onUpdate({ review_text_display: item.value })}
              >
                {item.label}
              </Button>
            ))}
          </div>
        </div>

        <RangeField
          label="Character Limit"
          value={settings.review_text_limit ?? 150}
          min={50}
          max={500}
          onChange={(value) => onUpdate({ review_text_limit: value })}
          suffix="characters"
        />
      </AccordionSection>

      <ComponentStyles
        settings={settings}
        onUpdate={onUpdate}
        accordion={accordion}
      />
    </>
  );
}
