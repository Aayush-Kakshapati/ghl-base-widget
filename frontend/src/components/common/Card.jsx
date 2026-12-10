import { twMerge } from "tailwind-merge";
import { useMemo } from "react";

export default function Card({ children, className = "", title = "", ...props }) {
    const baseClasses = "bg-white border border-gray-200 rounded-lg p-4 shadow-sm";
    const classes = useMemo(() => twMerge(baseClasses, className), [className]);
    return (
        <div
            className={classes}
            {...props}
        >
            {title && (
                <h1 className="text-md font-medium text-gray-900 mb-4">
                    {title}
                </h1>
            )}
            {children}
        </div>
    );
}