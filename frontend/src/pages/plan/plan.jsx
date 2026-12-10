import OverlayLoader from "../../components/common/OverlayLoader";
import { useState, useCallback, useEffect, useMemo } from "react";
import { openGhlUpgradePlansPage } from "../../utils/utils";
import DesktopPlanTable from "./components/desktop_plan_table";
import MobilePlanCardItem from "./components/mobile_plan_card_item";
import { billingPeriodLabel } from "../../utils/utils";
import Header from "../../components/common/Header";
import { useGetPlanListQuery } from "../../hooks/queries";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { useToast } from "../../providers/toast/useToast";
import { useSSO } from "../../providers/sso/useSSO";

export default function PlanPage() {
    const { sso } = useSSO()
    const { toast } = useToast()
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [pendingPlan, setPendingPlan] = useState(null)

    const { data, isLoading, error } = useGetPlanListQuery({ location_id: sso?.location_id })

    useEffect(() => {
        if (error) {
            toast("Failed to load plans", "error")
        }
    }, [error, toast])

    // Open the GHL app upgrade URL in a new tab
    const openGhlUpgradeUrl = useCallback(() => {
        openGhlUpgradePlansPage(sso?.plan_upgrade_url);
    }, [sso?.plan_upgrade_url]);

    const onCta = (plan) => {
        setPendingPlan(plan)
        setConfirmOpen(true)
    }

    const handleConfirm = () => {
        setConfirmOpen(false)
        openGhlUpgradeUrl()
    }

    const handleCancel = () => {
        setConfirmOpen(false)
        setPendingPlan(null)
    }

    const allPlans = useMemo(() => data || [], [data])

    const hasYearly = useMemo(
        () => allPlans.some((p) => p.subscription_type === "yearly"),
        [allPlans]
    )
    const hasMonthly = useMemo(
        () => allPlans.some((p) => p.subscription_type === "monthly"),
        [allPlans]
    )
    // Only surface the Monthly/Yearly switch when yearly plans are available.
    const showIntervalToggle = hasYearly

    const [billingInterval, setBillingInterval] = useState("monthly")

    // If only yearly plans exist, default the toggle to yearly.
    useEffect(() => {
        if (hasYearly && !hasMonthly) {
            setBillingInterval("yearly")
        }
    }, [hasYearly, hasMonthly])

    // Free plans (subscription_type "none") appear under both intervals.
    const plans = useMemo(() => {
        if (!showIntervalToggle) return allPlans
        return allPlans.filter(
            (p) => p.subscription_type === billingInterval || p.subscription_type === "none"
        )
    }, [allPlans, showIntervalToggle, billingInterval])

    return (
        <div>
            <Header title="Plans" description="Compare features and choose the plan that fits you" />
            {isLoading && (
                <OverlayLoader title="Loading plans..." message="Please wait while we fetch the plans" />
            )}

            {showIntervalToggle && (
                <div className="mt-8 flex justify-center">
                    <div className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 p-1">
                        {[
                            { key: "monthly", label: "Monthly" },
                            { key: "yearly", label: "Yearly" },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setBillingInterval(tab.key)}
                                aria-pressed={billingInterval === tab.key}
                                className={`rounded-full px-6 py-2 text-sm font-semibold transition-colors ${billingInterval === tab.key
                                    ? "bg-gray-900 text-white shadow-sm"
                                    : "text-gray-600 hover:text-gray-900"
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Desktop: comparison table */}
            <div className="mt-6">
                <DesktopPlanTable
                    plans={plans}
                    onCta={onCta}
                    isDisabled={false}
                    pendingPlanId={pendingPlan?.id}
                />
            </div>

            {/* Mobile: stacked cards */}
            <div className="mt-6 grid grid-cols-1 gap-6 md:hidden">
                {plans.map((p, i) => (
                    <MobilePlanCardItem
                        key={p.id || i}
                        title={p.name}
                        price={p.price}
                        period={billingPeriodLabel(p.subscription_type)}
                        services={p.services || []}
                        isActivePlan={p.is_active_plan}
                        onCta={() => onCta(p)}
                        isDisabled={false}
                        showSpinner={false}
                    />
                ))}
            </div>

            {(confirmOpen && pendingPlan) && (
                <>
                    <ConfirmDialog
                        open={confirmOpen}
                        title="Confirm plan change"
                        message={`Are you sure you want to switch to "${pendingPlan.name}"? You will be redirected to the payment page to complete the upgrade.`}
                        confirmText="Yes, continue"
                        cancelText="Cancel"
                        onConfirm={handleConfirm}
                        onCancel={handleCancel}
                        isProcessing={false}
                    />
                </>
            )}
        </div>
    )
}


