import React from "react";

export default function SectionHeader({
  icon,
  iconClass,
  title,
  description,
}) {
  return (
    <div className="flex items-center gap-3.5">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <h2 className="text-sm font-bold tracking-[-0.01em] text-gray-900">
          {title}
        </h2>

        <p className="mt-0.5 text-xs leading-5 text-gray-400">{description}</p>
      </div>
    </div>
  );
}
