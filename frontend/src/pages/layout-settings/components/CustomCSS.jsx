import { useRef, useState } from "react";
import EditorField from "./EditorField";

const CSS_COMPONENTS = [
  { label: "Widget Root", selector: "ghl-rw-root" },
  { label: "Header", selector: "ghl-rw-header" },
  { label: "Container", selector: "ghl-rw-content" },
  { label: "Place", selector: "ghl-rw-place" },
  { label: "Card", selector: "ghl-rw-card" },
  { label: "Text", selector: "ghl-rw-text" },
  { label: "Stars", selector: "ghl-rw-stars" },
  { label: "Avatar", selector: "ghl-rw-avatar" },
  { label: "Card Widget", selector: "ghl-rw-card-widget" },
  // { label: "Carousel", selector: "ghl-rw-carousel" },
  // { label: "Floating", selector: "ghl-rw-floating" },
  // { label: "Floating Panel", selector: "ghl-rw-floating-panel" },
  // { label: "Grid", selector: "ghl-rw-grid" },
  // { label: "List", selector: "ghl-rw-list" },
  // { label: "Badge", selector: "ghl-rw-badge" },
];

function CustomCSS({ value = "", onChange }) {
  const [selected, setSelected] = useState("");
  const editorRef = useRef(null);

  // The editor owns the in-progress draft, so the snippet is appended to what
  // the user is actually typing (not just the last value that passed validation).
  const insertSelector = (selector) => {
    setSelected(selector);
    editorRef.current?.appendSnippet(`.${selector} {\n  \n}`);
  };

  return (
    <div>
      <p className="mb-4 mt-0 text-xs leading-5 text-gray-400">
        Select a component to add its CSS selector.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {CSS_COMPONENTS.map((component) => (
          <button
            key={component.selector}
            type="button"
            onClick={() => insertSelector(component.selector)}
            className={`rounded-md border px-3 py-2 text-xs font-medium transition ${
              selected === component.selector
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {component.label}
          </button>
        ))}
      </div>

      <EditorField ref={editorRef} value={value} onChange={onChange} />
    </div>
  );
}

export default CustomCSS;
