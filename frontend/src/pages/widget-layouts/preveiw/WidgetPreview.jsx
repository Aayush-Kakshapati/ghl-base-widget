import "../preview.css";

import ListPreview from "./ListPreview";
import GridPreview from "./GridPreview";
import CarouselPreview from "./CarouselPreview";
import FloatingPreview from "./FloatingPreview";
import SummaryPreview from "./SummaryPreview";
import PlaceHeading from "../components/PlaceHeading";
import RatingPreview from "./RatingPreveiw";
import CardPreview from "./CardPreview";
import RatingBadgePreview from "./RatingBadgePreview";

import {
  boostCustomCss,
  getHeadingAlign,
  getWidgetThemeVars,
  selectReviews,
} from "../utils/widgetTheme";

const LAYOUTS = {
  list: ListPreview,
  grid: GridPreview,
  carousel: CarouselPreview,
  floating: FloatingPreview,
  card: CardPreview,
  rating_badge: RatingBadgePreview,
  summary: SummaryPreview,
  rating: RatingPreview,
};

const WITH_HEADER = new Set(["list", "grid", "carousel"]);

const OVERLAYS = new Set(["floating", "card", "rating_badge", "summary"]);

export default function WidgetPreview({
  displayType,
  reviews = [],
  settings = {},
  place,
}) {
  const currentDisplayType = displayType || settings.display_type || "carousel";

  const floatingType = settings.floating_type || "default";

  const layoutKey =
    currentDisplayType === "floating"
      ? floatingType === "card"
        ? "card"
        : floatingType === "rating_badge"
          ? "rating_badge"
          : "floating"
      : currentDisplayType;

  const Layout = LAYOUTS[layoutKey] || ListPreview;

  const selected = selectReviews(reviews, settings);

  let body;

  if (!selected.length) {
    body = (
      <div className="ghl-rw-status ghl-rw-status-empty">
        No reviews to show yet.
      </div>
    );
  } else {
    const layout = (
      <Layout reviews={selected} settings={settings} place={place} />
    );

    body = OVERLAYS.has(layoutKey) ? (
      <div className="ghl-rw-preview-stage" data-preview-layout={layoutKey}>
        {layout}
      </div>
    ) : (
      layout
    );
  }

  return (
    <div
      className="ghl-rw-root"
      data-display-type={currentDisplayType}
      data-floating-type={floatingType}
      data-heading-align={getHeadingAlign(settings)}
      data-react-preview="true"
      style={getWidgetThemeVars(settings)}
    >
      {settings.custom_css && (
        <style>{boostCustomCss(settings.custom_css)}</style>
      )}

      {settings.enable_header !== false && WITH_HEADER.has(layoutKey) && (
        <PlaceHeading place={place} reviews={selected} settings={settings} />
      )}

      {body}
    </div>
  );
}
