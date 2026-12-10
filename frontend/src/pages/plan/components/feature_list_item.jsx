import { Check, X } from "lucide-react";

export default function FeatureListItem({ ok, title, description, value }) {
    const hasValue = typeof value === 'string' && value.trim().length > 0
    return (
        <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
                <div className={`text-sm font-medium ${ok || hasValue ? 'text-gray-900' : 'text-gray-400'}`}>{title}</div>
                {description && (
                    <div className="mt-0.5 text-xs leading-relaxed text-gray-500">{description}</div>
                )}
            </div>
            <div className="mt-0.5 shrink-0">
                {hasValue ? (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700">
                        {value.trim()}
                    </span>
                ) : ok ? (
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                ) : (
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-gray-400">
                        <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                )}
            </div>
        </div>
    )
}
