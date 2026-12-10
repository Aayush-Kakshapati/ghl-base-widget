import React from "react";

export default function AlertDialog({
  open = false,
  title = "Please confirm",
  message = "",
  cancelText = "OK",
  onCancel,
  isProcessing = false,
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
        <div className="text-lg font-semibold text-gray-900">{title}</div>
        {message && <p className="mt-2 text-sm text-gray-600">{message}</p>}
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gray-900 hover:bg-black disabled:opacity-70"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}
