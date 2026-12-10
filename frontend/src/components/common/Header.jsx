import { ArrowLeft, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCallback, useMemo } from "react";

export default function Header({
    title,
    description,
    backButtonText,
    onBackBtnClick,
    action,
    showBackButton = false,
    backBtnPosition = "left",
    backButtonDisabled = false,
}) {
    const navigate = useNavigate();
    const validPositions = useMemo(() => ["left", "top"], []);
    const resolvedBackBtnPosition = validPositions.includes(backBtnPosition) ? backBtnPosition : "left";
    // left = button inline with title, top = button above
    const isLeft = resolvedBackBtnPosition === "left"; 

    const onBackClicked = useCallback(() => {
        if (onBackBtnClick) {
            onBackBtnClick();
        } else {
            navigate(-1);
        }
    }, [onBackBtnClick, navigate]);

    const classNames = useMemo(
        () => ({
            // main container: action is always last, gap-2 between left section and action
            // stacks on small screens, side-by-side on larger screens
            main: "mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
            // how the back button relates to the title/description
            contentWrapper: isLeft ? "flex items-center" : "flex flex-col",
            button: `inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 disabled:cursor-not-allowed disabled:opacity-50 ${isLeft ? "mr-3 p-1 text-gray-600 hover:bg-gray-100 hover:text-gray-900" : "mb-1.5 text-xs text-gray-600 hover:text-gray-900"}`,
            icon: isLeft ? "h-5 w-5" : "h-3.5 w-3.5",
        }),
        [isLeft]
    );

    return (
        <div className={classNames.main}>
            <div className={classNames.contentWrapper}>
                {showBackButton && (
                    <button
                        type="button"
                        onClick={onBackClicked}
                        className={classNames.button}
                        aria-label={backButtonText || "Go back"}
                        title={backButtonText || "Go back"}
                        disabled={backButtonDisabled}
                    >
                        {isLeft ? (
                            <ArrowLeft className={classNames.icon} />
                        ) : (
                            <ChevronLeft className={classNames.icon} />
                        )}
                        {!isLeft && backButtonText && <span>{backButtonText}</span>}
                    </button>
                )}
                <div className="flex flex-col">
                    <h1 className="text-xl font-bold text-gray-900">{title}</h1>
                    {description && <p className="text-gray-600 mt-1.5">{description}</p>}
                </div>
            </div>
            {action && <div className="flex items-center justify-end">{action}</div>}
        </div>
    );
}