import Button from "../../../components/common/Button";

export default function SegmentedField({
  label,
  value,
  options,
  onChange,
  columns,
}) {
  const cols = columns || Math.min(options.length, 4);

  return (
    <div>
      <label className="mb-2.5 block text-[13px] font-semibold text-gray-800">
        {label}
      </label>

      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {options.map((item) => (
          <Button
            key={item.value}
            variant={value === item.value ? "primary" : "secondary"}
            size="sm"
            style={item.style}
            aria-pressed={value === item.value}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
