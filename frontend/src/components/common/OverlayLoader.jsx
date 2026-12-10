export default function OverlayLoader({title = "Please Wait...", message}) {
    return (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 shadow-xl max-w-sm w-full mx-4">
          <div className="flex flex-col items-center text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {title}
            </h3>
            {message && <p className="text-gray-600">{message}</p>}
          </div>
        </div>
      </div>
    );
}