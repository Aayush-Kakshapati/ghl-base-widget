import { useMemo } from "react";
import { twMerge } from "tailwind-merge";

export default function Badge({ label, className="", variant = "default" }) {
    const variantClasses = {
        default: "bg-gray-100 text-gray-800",
        primary: "bg-blue-100 text-blue-800",
        secondary: "bg-green-100 text-green-800",
        danger: "bg-red-100 text-red-800",
        warning: "bg-yellow-100 text-yellow-800",
        info: "bg-purple-100 text-purple-800",
    }
    const variantClass = variantClasses[variant] || variantClasses.default;
    const baseClasses = "inline-flex items-center justify-center px-2 py-1 text-xs font-medium rounded-full";
    const classes = useMemo(() => twMerge(baseClasses, variantClass, className), [className, variantClass]);
    return (
        <div className={classes}>
            {label}
        </div>
    )
}