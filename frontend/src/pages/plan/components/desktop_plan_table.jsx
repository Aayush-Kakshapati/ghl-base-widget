import { useMemo } from "react";
import { Check, X } from "lucide-react";
import Loader from "../../../components/common/Loader";
import { billingPeriodLabel } from "../../../utils/utils";

export default function DesktopPlanTable({ plans, onCta, isDisabled, pendingPlanId }) {
    // Build a union of all features with first non-null description
    const featureRows = useMemo(() => {
        const map = new Map()
        plans.forEach(p => (p.services || []).forEach(s => {
            if (!map.has(s.title)) {
                map.set(s.title, { title: s.title, description: s.description || null })
            } else {
                const existing = map.get(s.title)
                if (!existing.description && s.description) existing.description = s.description
            }
        }))
        return Array.from(map.values())
    }, [plans])

    const planFeatureMap = useMemo(() => {
        const map = {}
        plans.forEach(p => {
            const inner = {}
                ; (p.services || []).forEach(s => { inner[s.title] = { status: !!s.status, value: s.value } })
            map[p.id] = inner
        })
        return map
    }, [plans])

    const renderCell = (feat) => {
        const hasValue = typeof feat?.value === 'string' && feat.value.trim().length > 0
        if (hasValue) {
            return <span className="text-sm font-semibold text-gray-900">{feat.value.trim()}</span>
        }
        if (feat?.status) {
            return (
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                </span>
            )
        }
        return (
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-100 text-gray-400">
                <X className="w-4 h-4" strokeWidth={2.5} />
            </span>
        )
    }

    return (
        <div className="hidden md:block">
            <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
                <table className="min-w-full border-separate border-spacing-0">
                    <thead>
                        <tr>
                            <th scope="col" className="py-8 pl-8 pr-4 text-left align-bottom">
                                <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Features</span>
                            </th>
                            {plans.map((p, i) => {
                                const active = p.is_active_plan
                                return (
                                    <th
                                        key={p.id || i}
                                        scope="col"
                                        className={`px-6 py-8 text-center align-bottom ${active ? 'bg-emerald-50/50 border-t-2 border-emerald-500 rounded-t-xl' : ''}`}
                                    >
                                        {active && (
                                            <div className="mb-2 flex justify-center">
                                                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                                                    Current plan
                                                </span>
                                            </div>
                                        )}
                                        <div className="text-base font-semibold text-gray-900">{p.name}</div>
                                        <div className="mt-2 flex items-end justify-center gap-1">
                                            <span className="text-3xl font-bold tracking-tight text-gray-900">${p.price}</span>
                                            <span className="text-sm font-medium text-gray-400 mb-1">{billingPeriodLabel(p.subscription_type)}</span>
                                        </div>
                                    </th>
                                )
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {featureRows.map((row, rowIdx) => (
                            <tr key={rowIdx} className="group">
                                <td className="border-t border-gray-100 py-5 pl-8 pr-4 align-top max-w-[280px] group-hover:bg-gray-50/60 transition-colors">
                                    <div className="text-sm font-medium text-gray-900">{row.title}</div>
                                    {row.description && (
                                        <div className="mt-1 text-xs leading-relaxed text-gray-500">{row.description}</div>
                                    )}
                                </td>
                                {plans.map((p, i) => {
                                    const feat = planFeatureMap[p.id]?.[row.title]
                                    const active = p.is_active_plan
                                    return (
                                        <td
                                            key={(p.id || i) + '-' + rowIdx}
                                            className={`border-t border-gray-100 py-5 px-6 text-center align-middle transition-colors ${active ? 'bg-emerald-50/50' : 'group-hover:bg-gray-50/60'}`}
                                        >
                                            {renderCell(feat)}
                                        </td>
                                    )
                                })}
                            </tr>
                        ))}
                        <tr>
                            <td className="py-8 pl-8 pr-4"></td>
                            {plans.map((p, i) => {
                                const active = p.is_active_plan
                                return (
                                    <td key={p.id || i} className={`py-8 px-6 text-center align-top ${active ? 'bg-emerald-50/50 rounded-b-xl' : ''}`}>
                                        {active ? (
                                            <button disabled className="inline-flex w-full max-w-[200px] items-center justify-center rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 cursor-default">
                                                Current plan
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => onCta(p)}
                                                disabled={isDisabled}
                                                className="inline-flex w-full max-w-[200px] items-center justify-center rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-black disabled:opacity-70 disabled:cursor-not-allowed"
                                            >
                                                {isDisabled && pendingPlanId === p.id ? <Loader /> : 'Choose plan'}
                                            </button>
                                        )}
                                    </td>
                                )
                            })}
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    )
}
