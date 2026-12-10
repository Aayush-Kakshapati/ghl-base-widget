import { useMemo } from "react";

function renderMessageContent(msg) {
    const parsedMsg = JSON.parse(msg);
    if (typeof parsedMsg === "string") {
        return parsedMsg;
    }
    if (typeof parsedMsg === "object" && parsedMsg !== null) {
        try {
            // If the parsedMsg is an object, show the values as a list.
            return (
                <ul className="list-disc pl-5">
                    {Object.entries(parsedMsg).map(([key, value]) => (
                        <li key={key}>
                            {Array.isArray(value) ? value.join(", ") : String(value)}
                        </li>
                    ))}
                </ul>
            );
        } catch {
            return String(parsedMsg);
        }
    }
    if(Array.isArray(parsedMsg)) {
        return (
            <ul className="list-disc pl-5">
                {parsedMsg.map((item, idx) => (
                    <li key={idx}>{Array.isArray(item) ? item.join(", ") : String(item)}</li>
                ))}
            </ul>
        );
    }
    return String(parsedMsg);
}

export default function AlertBox({ title, message, btnText, onBtnClick, type = 'error' }) {
    const alertClassNames = useMemo(() => {
        let classnames = ""
        if(type === 'success') {
            classnames = 'text-green-800 border border-green-300 bg-green-50 ';
        } else if(type === 'warning') {
            classnames = 'text-yellow-800 border border-yellow-300 bg-yellow-50 ';
        } else if (type === 'error'){
            classnames = 'text-red-800 border border-red-300 bg-red-50 ';
        } else if(type === 'info'){
            classnames = 'text-blue-800 border border-blue-300 bg-blue-50 ';
        } else {
            classnames = 'text-gray-800 border border-gray-300 bg-gray-50 ';
        }
        return classnames;
    }, [type]);

    const btnClassNames = useMemo(() => {
        let classnames = ""
        if(type === 'success') {
            classnames = 'text-white bg-green-800 hover:bg-green-900 focus:ring-4 focus:outline-none focus:ring-green-300 font-medium rounded-lg text-xs px-3 py-1.5 me-2 text-center inline-flex items-center dark:bg-green-600 dark:hover:bg-green-700 dark:focus:ring-green-800';
        } else if(type === 'warning') {
            classnames = 'text-white bg-yellow-800 hover:bg-yellow-900 focus:ring-4 focus:outline-none focus:ring-yellow-300 font-medium rounded-lg text-xs px-3 py-1.5 me-2 text-center inline-flex items-center dark:bg-yellow-600 dark:hover:bg-yellow-700 dark:focus:ring-yellow-800';
        }
        if(type === 'error'){
            classnames = 'text-white bg-red-800 hover:bg-red-900 focus:ring-4 focus:outline-none focus:ring-red-300 font-medium rounded-lg text-xs px-3 py-1.5 me-2 text-center inline-flex items-center dark:bg-red-600 dark:hover:bg-red-700 dark:focus:ring-red-800';
        }
        if(type === 'info'){
            classnames = 'text-white bg-blue-800 hover:bg-blue-900 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-xs px-3 py-1.5 me-2 text-center inline-flex items-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800';
        }
        if(type === 'default'){
            classnames = 'text-white bg-gray-800 hover:bg-gray-900 focus:ring-4 focus:outline-none focus:ring-gray-300 font-medium rounded-lg text-xs px-3 py-1.5 me-2 text-center inline-flex items-center dark:bg-gray-600 dark:hover:bg-gray-700 dark:focus:ring-gray-800';
        }
        return classnames;
    }, [type]);

    if (!message) return <></>;

    return (
        <div className={`p-4 mb-4 rounded-lg ${alertClassNames}`} role="alert">
            <div className="flex items-center">
                <h3 className="text-lg font-medium">{title}</h3>
            </div>
            <div className="mt-2 mb-4 text-sm">
                {renderMessageContent(message)}
            </div>
            {onBtnClick && btnText && (
                <div className="flex">
                    <button type="button" className={` ${btnClassNames}`} onClick={onBtnClick}>
                        {btnText}
                    </button>
                </div>
            )}
        </div>
    )
}