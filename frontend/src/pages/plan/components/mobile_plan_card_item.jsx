import { Loader as LoaderIcon } from "lucide-react";
import FeatureListItem from "./feature_list_item";

export default function MobilePlanCardItem({ title, price, period = '', services, isActivePlan = false, onCta, isDisabled = false, showSpinner = false }) {
    return (
        <div className={`rounded-2xl bg-white shadow-sm overflow-hidden transition-shadow ${isActivePlan ? 'ring-2 ring-emerald-500' : 'border border-gray-200'}`}>
            {isActivePlan && (
                <div className="bg-emerald-500 px-6 py-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-white">
                    Current plan
                </div>
            )}
            <div className="p-6">
                <div className="text-base font-semibold text-gray-900">{title}</div>
                <div className="mt-2 flex items-end gap-1">
                    <div className="text-4xl font-bold tracking-tight text-gray-900">${price}</div>
                    <div className="text-sm font-medium text-gray-400 mb-1.5">{period}</div>
                </div>

                <div className="mt-6 h-px bg-gray-100" />

                <div className="mt-5 space-y-4">
                    {(services || []).map((f, i) => (
                        <FeatureListItem key={i} ok={!!f.status} title={f.title} description={f.description} value={f.value} />
                    ))}
                </div>

                <div className="mt-7">
                    {isActivePlan ? (
                        <button disabled className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold border border-emerald-200 bg-white text-emerald-700 cursor-default">
                            Current plan
                        </button>
                    ) : (
                        <button
                            onClick={onCta}
                            disabled={isDisabled}
                            className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm bg-gray-900 text-white transition-colors hover:bg-black disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {showSpinner ? <LoaderIcon className="w-4 h-4 animate-spin" /> : 'Choose plan'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
