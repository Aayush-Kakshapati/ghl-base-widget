import { Crown, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCallback } from "react";

export default function UpgradePlanBadge() {
    const navigate = useNavigate();
    
    const onUpgrade = useCallback(() => {
        navigate("/custompage/plans");
    }, [navigate]);

    const buttonStyles = "cursor-pointer inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-green-300 text-black-700 hover:bg-green-400 transition-colors flex justify-center items-center";
    
    return (
            <div className={buttonStyles} onClick={onUpgrade}>
                <Crown className="w-4 h-4" />
                <span className="text-sm font-normal">Upgrade Plan</span>
            </div>
    );
}