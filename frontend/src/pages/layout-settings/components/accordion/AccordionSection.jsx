import "./accordion.css";

/*
 * One accordion item. Uses the shared `sp-acc*` classes (accordion.css), the
 * same ones the GHL builder settings panel uses (builder/style.css).
 *
 * The panel stays mounted when collapsed (just `hidden`), so in-progress
 * state such as the Custom CSS editor draft is never lost.
 *
 * `tone`: violet | amber | emerald | rose | yellow | indigo | teal | orange | slate
 */
export default function AccordionSection({
  id,
  title,
  description,
  tone,
  icon,
  open,
  onToggle,
  children,
}) {
  const panelId = `settings-panel-${id}`;
  const triggerId = `settings-trigger-${id}`;

  return (
    <div className={`sp-acc${open ? " is-open" : ""}`}>
      <h3 className="sp-acc-heading">
        <button
          type="button"
          id={triggerId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => onToggle(id)}
          className="sp-acc-trigger"
        >
          <span className="sp-acc-head">
            <span
              className={`sp-acc-icon${tone ? ` sp-acc-icon--${tone}` : ""}`}
            >
              {icon}
            </span>
            <span className="sp-acc-text">
              <span className="sp-acc-title">{title}</span>
              {description && (
                <span className="sp-acc-desc">{description}</span>
              )}
            </span>
          </span>

          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="sp-acc-chevron"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </h3>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        className="sp-acc-panel"
      >
        <div className="sp-acc-body">{children}</div>
      </div>
    </div>
  );
}

export function Subsection({ title, children }) {
  return (
    <div className="sp-acc-group">
      <h4 className="sp-acc-subhead">{title}</h4>
      {children}
    </div>
  );
}

export function Divider() {
  return <div className="sp-acc-divider" />;
}
