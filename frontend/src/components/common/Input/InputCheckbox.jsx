import { useMemo } from "react";

export default function InputCheckbox({ label, value, onChange, className = "", disabled = false }) {
    const checkboxClassNames = useMemo(() => {
        return `h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900 ${className} ${disabled ? 'cursor-not-allowed' : ''}`;
    }, [className, disabled]);
    
    return (
        <label className={`inline-flex items-center gap-2 text-sm ${className} ${disabled ? 'opacity-50' : ''}`}>
            <input
                type="checkbox"
                className={checkboxClassNames}
                checked={value}
                onChange={(e) => onChange(e.target.checked)}
                disabled={disabled}
            />
            <span>{label}</span>
        </label>
    );
}