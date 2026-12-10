import { useMemo } from "react";

export default function InputText({
    id, 
    label, 
    helperText, 
    name,
    value, 
    onChange, 
    type = "text", 
    placeholder = "", 
    required = false,
    error = false,
    errorMessage = null,
    disabled = false,
    className = "",
    prefix = null,
    disablePreviousDate = false,
    labelClassName = "text-xs font-medium text-gray-700",
}) {   
    const minDate = useMemo(() => {
        if (type !== "date" || !disablePreviousDate) return undefined;

        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }, [type, disablePreviousDate]);

    const inputClassNames = useMemo(() => {
        let classnames = `block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-200`;
        if(error) {
            classnames += ' border-red-500';
        }
        if(disabled) {
            classnames += ' bg-gray-100 cursor-not-allowed';
        }
        if(prefix) {
            // Extra left padding to avoid overlap with the prefix adornment
            classnames += ' pl-8';
        }
        return classnames;
    }, [error, disabled, prefix]);



    return (
        <div className={`mb-3 last:mb-0 space-y-2 ${className}`}>
            <label 
                htmlFor={id} 
                className={labelClassName}
            >
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
                {prefix && <span className="absolute inset-y-0 left-0 flex items-center px-3 text-gray-400 pointer-events-none">{prefix}</span>}
                <input 
                    id={id}
                    name={name}
                    type={type} 
                    value={value} 
                    onChange={onChange} 
                    placeholder={placeholder} 
                    className={inputClassNames}
                    required={required}
                    disabled={disabled}
                    min={minDate}
                />
            </div>
            {error && <p className="text-xs text-red-500">{errorMessage}</p>}
            {helperText && <p className="text-xs text-gray-500">{helperText}</p>}
        </div>
    );
}   