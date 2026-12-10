export default function Loader({ message = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-3">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
      {message && (
        <p className="text-sm text-gray-500">{message}</p>
      )}
    </div>
  );
}


