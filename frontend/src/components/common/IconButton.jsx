export default function IconButton({
    ariaLabel,
    onClick,
    disabled = false,
    variant = "default",
    shape = "rectangle", // "circle" | "rectangle"
    tooltip,
    className = "",
    children,
}) {
    const shapeClasses = {
        circle: "h-9 w-9 rounded-full",
        rectangle: "h-9 px-3 rounded-md",
    };

    const baseClasses =
        "inline-flex items-center justify-center border transition-colors shadow-sm hover:shadow-md disabled:shadow-none";

    const variantClasses = {
        default: "border-gray-200 text-gray-600 hover:bg-gray-100",
        danger: "border-red-200 text-red-600 hover:bg-red-50",
    };

    const disabledClasses = disabled ? "opacity-60 cursor-not-allowed border-gray-200 text-gray-400 hover:bg-transparent" : "";

    const colorClasses = disabled
        ? "border-gray-200 text-gray-400 bg-gray-100"
        : variantClasses[variant] || variantClasses.default;

    return (
        <span className="relative inline-flex group">
            <button
                type="button"
                aria-label={ariaLabel}
                onClick={onClick}
                disabled={disabled}
                className={`${baseClasses} ${shapeClasses[shape] || shapeClasses.circle} ${colorClasses} ${disabledClasses} ${className}`}
            >
                {ariaLabel && <span className="sr-only">{ariaLabel}</span>}
                {children}
            </button>
            {tooltip && (
                <span
                    className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                    role="tooltip"
                >
                    {tooltip}
                </span>
            )}
        </span>
    );
}

