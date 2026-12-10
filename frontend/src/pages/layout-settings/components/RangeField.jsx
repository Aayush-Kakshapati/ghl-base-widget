function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  totalReviews,
}) {
  const currentValue = value ?? min;

  const percentage =
    max === min
      ? 0
      : Math.min(100, Math.max(0, ((currentValue - min) / (max - min)) * 100));

  const handleChange = (e) => {
    const num = Number(e.target.value);

    if (Number.isNaN(num)) return;

    const clamped = Math.min(Math.max(num, min), max);

    onChange(clamped);
  };

  return (
    <div className="group w-full">
      {/* Header */}
      <div className="mb-1 flex items-center justify-between">
        <label
          htmlFor={`range-${label}`}
          className="text-[13px] font-semibold tracking-[-0.01em] text-gray-800"
        >
          {label}
        </label>

        <div className="flex items-baseline">
          <span className="text-sm font-semibold tabular-nums text-gray-900">
            {currentValue}
          </span>

          {suffix && (
            <span className="ml-1 text-xs font-medium text-gray-400">
              {suffix}
            </span>
          )}
        </div>
      </div>

      {/* Slider */}
      <div className="relative h-4 w-full">
        {/* Track */}
        <div className="absolute top-1/2 left-0 h-2 w-full -translate-y-1/2 overflow-hidden rounded-full bg-gray-200">
          {/* Active track */}
          <div
            className="absolute top-0 left-0 h-full rounded-full bg-indigo-500 transition-[width] duration-100 ease-out"
            style={{
              width: `${percentage}%`,
            }}
          />
        </div>

        {/* Native range */}
        <input
          id={`range-${label}`}
          type="range"
          min={min}
          max={max}
          step={step}
          value={currentValue}
          onChange={handleChange}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={currentValue}
          className="
            absolute inset-0
            h-full w-full
            cursor-pointer
            appearance-none
            bg-transparent
            outline-none

            /* WebKit track */
            [&::-webkit-slider-runnable-track]:h-2
            [&::-webkit-slider-runnable-track]:rounded-full
            [&::-webkit-slider-runnable-track]:bg-transparent

            /* WebKit thumb */
            [&::-webkit-slider-thumb]:mt-[-4px]
            [&::-webkit-slider-thumb]:h-4
            [&::-webkit-slider-thumb]:w-4
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:border-2
            [&::-webkit-slider-thumb]:border-white
            [&::-webkit-slider-thumb]:bg-indigo-500
            [&::-webkit-slider-thumb]:shadow-[0_1px_4px_rgba(0,0,0,0.25)]
            [&::-webkit-slider-thumb]:transition-transform
            [&::-webkit-slider-thumb]:duration-150
            [&::-webkit-slider-thumb]:ease-out
            hover:[&::-webkit-slider-thumb]:scale-110
            active:[&::-webkit-slider-thumb]:scale-125

            /* Firefox */
            [&::-moz-range-track]:h-2
            [&::-moz-range-track]:rounded-full
            [&::-moz-range-track]:bg-transparent

            [&::-moz-range-thumb]:h-4
            [&::-moz-range-thumb]:w-4
            [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:border-2
            [&::-moz-range-thumb]:border-white
            [&::-moz-range-thumb]:bg-indigo-500
            [&::-moz-range-thumb]:shadow-[0_1px_4px_rgba(0,0,0,0.25)]
          "
        />
      </div>

      {/* Min / Max */}
      <div className="mt-0 flex justify-between text-[10px] font-medium text-gray-400">
        <span>
          {min}
          {suffix && ` ${suffix}`}
        </span>

        <span>
          {max}
          {suffix && ` ${suffix}`}
        </span>
      </div>

      {/* Reviews */}
      {totalReviews !== undefined && (
        <p className="mt-1 text-[10px] font-medium text-gray-400">
          {totalReviews.toLocaleString()} reviews available
        </p>
      )}
    </div>
  );
}

export default RangeField;
