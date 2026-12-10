import InputColor from "../../../components/common/Input/InputColor";
import RangeField from "./RangeField";
import AccordionSection, {
  Divider,
  Subsection,
} from "./accordion/AccordionSection";
import SelectField from "./SelectField";
import { FONT_FAMILIES } from "../../widget-layouts/utils/styleUtils";

const FONT_FAMILY_OPTIONS = [
  { label: "Default", value: "inherit" },
  { label: "Serif", value: "serif" },
  { label: "Mono", value: "mono" },
  { label: "Rounded", value: "rounded" },
].map((option) => ({
  ...option,
  style: { fontFamily: FONT_FAMILIES[option.value] },
}));

const FONT_WEIGHT_OPTIONS = [
  { label: "Thin", value: 200 },
  { label: "Normal", value: 400 },
  { label: "Semi-bold", value: 500 },
  { label: "Bold", value: 700 },
];

const ALIGNMENT_OPTIONS = [
  { label: "Left", value: "left" },
  { label: "Center", value: "center" },
  { label: "Right", value: "right" },
];

const SHADOW_OPTIONS = [
  { label: "None", value: "none" },
  { label: "Small", value: "sm" },
  { label: "Medium", value: "md" },
  { label: "Large", value: "lg" },
];

// const AVATAR_SHAPE_OPTIONS = [
//   { label: "Circle", value: "circle" },
//   { label: "Rounded", value: "rounded" },
//   { label: "Square", value: "square" },
// ];

const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  className: "h-5 w-5",
  stroke: "currentColor",
  strokeWidth: "1.8",
};

function Section({ id, accordion, ...props }) {
  return (
    <AccordionSection
      id={id}
      open={accordion.isOpen(id)}
      onToggle={accordion.toggle}
      {...props}
    />
  );
}

export default function ComponentStyles({ settings, onUpdate, accordion }) {
  const type = settings.display_type;

  // const hasHeader = ["list", "grid", "carousel", "card"].includes(type);
  // const hasReviewCards = ["list", "grid", "carousel", "floating"].includes(
  //   type,
  // );

  return (
    <>
      {/* Stars */}
      <Section
        id="stars"
        accordion={accordion}
        title="Stars"
        description="Size, spacing and empty-star colour"
        tone="yellow"
        icon={
          <svg {...svgProps}>
            <path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" />
          </svg>
        }
      >
        <RangeField
          label="Star size"
          value={settings.star_size ?? 14}
          min={8}
          max={32}
          suffix="px"
          onChange={(value) => onUpdate({ star_size: value })}
        />

        <RangeField
          label="Star spacing"
          value={settings.star_spacing ?? 2}
          min={0}
          max={8}
          suffix="px"
          onChange={(value) => onUpdate({ star_spacing: value })}
        />

        <InputColor
          label="Star rating"
          ariaLabel="Star color"
          value={settings.star_color}
          onChange={(value) => onUpdate({ star_color: value })}
        />

        <InputColor
          label="Empty star"
          ariaLabel="Empty star color"
          value={settings.star_empty_color || "#D1D5DB"}
          onChange={(value) => onUpdate({ star_empty_color: value })}
        />
      </Section>

      {/* Typography */}
      <Section
        id="typography"
        accordion={accordion}
        title="Typography"
        description="Font style and text colours"
        tone="indigo"
        icon={
          <svg {...svgProps}>
            <path d="M5 7V5h14v2M12 5v14M9 19h6" />
          </svg>
        }
      >
        <Subsection title="Font">
          <SelectField
            label="Font style"
            value={settings.font_family || "inherit"}
            options={FONT_FAMILY_OPTIONS}
            onChange={(value) => onUpdate({ font_family: value })}
          />

          <RangeField
            label="Text size"
            value={settings.font_size}
            min={10}
            max={24}
            suffix="px"
            onChange={(value) =>
              onUpdate({
                font_size: value,
              })
            }
          />
        </Subsection>

        <Divider />

        <Subsection title="Text weight">
          <SelectField
            label="Review text weight"
            value={settings.font_weight ?? "Normal"}
            options={FONT_WEIGHT_OPTIONS}
            onChange={(value) => onUpdate({ font_weight: value })}
          />

          <SelectField
            label="Reviewer name weight"
            value={settings.reviewer_name_weight ?? "Normal"}
            options={FONT_WEIGHT_OPTIONS}
            onChange={(value) => onUpdate({ reviewer_name_weight: value })}
          />
        </Subsection>

        {settings.review_text_display === "read-more" && (
          <>
            <Divider />
            <InputColor
              label="Read more button"
              ariaLabel="Read more button color"
              value={settings.link_color || "#7B8270"}
              onChange={(value) => onUpdate({ link_color: value })}
            />
          </>
        )}
      </Section>

      {/* Header */}
      {
        <Section
          id="header"
          accordion={accordion}
          title="Header"
          description="Place name and rating"
          tone="teal"
          icon={
            <svg {...svgProps}>
              <path d="M5 6h14M5 11h9M5 16h6" />
            </svg>
          }
        >
          <RangeField
            label="Place name size"
            value={settings.heading_font_size ?? 24}
            min={12}
            max={48}
            suffix="px"
            onChange={(value) => onUpdate({ heading_font_size: value })}
          />

          <SelectField
            label="Place name weight"
            value={settings.heading_font_weight ?? 600}
            options={FONT_WEIGHT_OPTIONS}
            onChange={(value) => onUpdate({ heading_font_weight: value })}
          />

          {type !== "card" && (
            <SelectField
              label="Alignment"
              value={settings.heading_alignment || "center"}
              options={ALIGNMENT_OPTIONS}
              onChange={(value) => onUpdate({ heading_alignment: value })}
            />
          )}

          {settings.display_type != "rating" &&
            settings.enable_header == true && (
              <>
                <Divider />
                <RangeField
                  label="Image Size"
                  value={settings.thumbnail_size ?? 60}
                  min={30}
                  max={150}
                  suffix="px"
                  onChange={(value) => onUpdate({ thumbnail_size: value })}
                />

                <RangeField
                  label="Image Radius"
                  value={settings.thumbnail_radius ?? 6}
                  min={0}
                  max={75}
                  suffix="px"
                  onChange={(value) => onUpdate({ thumbnail_radius: value })}
                />
                <Divider />
              </>
            )}

          <InputColor
            label="Place name color"
            ariaLabel="Place name color"
            value={settings.heading_color}
            fallback={settings.text_color}
            resetLabel="Use text color"
            onChange={(value) => onUpdate({ heading_color: value })}
          />
        </Section>
      }

      {/* Card style */}

      <Section
        id="card-style"
        accordion={accordion}
        title="Card style"
        description="Spacing, borders, shadows and avatar"
        tone="orange"
        icon={
          <svg {...svgProps}>
            <rect x="4" y="5" width="16" height="14" rx="3" />
            <circle cx="9" cy="11" r="1.6" />
            <path d="M13 10h4M13 13h4" />
          </svg>
        }
      >
        <Subsection title="Spacing & borders">
          <RangeField
            label="Card Spacing"
            value={settings.card_spacing ?? 12}
            min={0}
            max={24}
            suffix="px"
            onChange={(value) => onUpdate({ card_spacing: value })}
          />

          <RangeField
            label="Card padding"
            value={settings.card_padding ?? 12}
            min={0}
            max={24}
            suffix="px"
            onChange={(value) => onUpdate({ card_padding: value })}
          />

          <RangeField
            label="Corner radius"
            value={settings.card_border_radius ?? 12}
            min={0}
            max={50}
            suffix="px"
            onChange={(value) => onUpdate({ card_border_radius: value })}
          />

          <RangeField
            label="Border width"
            value={settings.card_border_width ?? 1}
            min={0}
            max={6}
            suffix="px"
            onChange={(value) => onUpdate({ card_border_width: value })}
          />
        </Subsection>

        <Divider />

        <Subsection title="Appearance">
          <SelectField
            label="Shadow"
            value={settings.card_shadow || "none"}
            options={SHADOW_OPTIONS}
            onChange={(value) => onUpdate({ card_shadow: value })}
          />
        </Subsection>

        <Divider />

        <Subsection title="Reviewer avatar">
          <RangeField
            label="Avatar size"
            value={settings.avatar_size ?? 32}
            min={24}
            max={56}
            suffix="px"
            onChange={(value) => onUpdate({ avatar_size: value })}
          />

          {/* <SelectField
              label="Avatar shape"
              value={settings.avatar_shape || "circle"}
              options={AVATAR_SHAPE_OPTIONS}
              onChange={(value) => onUpdate({ avatar_shape: value })}
            /> */}
        </Subsection>
      </Section>
    </>
  );
}
