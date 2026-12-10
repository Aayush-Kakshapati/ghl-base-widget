import { useMemo } from "react";

export default function InputTextArea({
    id, 
    label, 
    helperText, 
    name,
    value, 
    onChange, 
    rows = 3, 
    placeholder = "", 
    required = false,
    error = false,
    errorMessage = null,
    disabled = false
}) {   
    const inputClassNames = useMemo(() => {
        let classnames = `block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-200`;
        if(error) {
            classnames += ' border-red-500';
        }
        if(disabled) {
            classnames += ' bg-gray-100 cursor-not-allowed';
        }
        return classnames;
    }, [error, disabled]);

    return (
        <div className="mb-3 last:mb-0 space-y-2">
            <label 
                htmlFor={id} 
                className="text-xs font-medium text-gray-700"
            >
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <textarea 
                id={id}
                name={name}
                rows={rows} 
                value={value} 
                onChange={onChange} 
                placeholder={placeholder} 
                className={inputClassNames}
                required={required}
                disabled={disabled}
            ></textarea>
            {error && <p className="text-xs text-red-500">{errorMessage}</p>}
            {helperText && <p className="text-xs text-gray-500">{helperText}</p>}
        </div>
    );
}   