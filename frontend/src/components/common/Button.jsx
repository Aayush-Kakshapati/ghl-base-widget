import clsx from "clsx";

const baseClasses =
  "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed";

const variantClasses = {
  primary:
    "bg-gray-900 text-white hover:bg-gray-800 focus-visible:ring-gray-900",
  secondary:
    "bg-gray-100 text-gray-900 hover:bg-gray-200 focus-visible:ring-gray-300 shadow-sm hover:shadow-md",
  ghost:
    "bg-transparent text-gray-700 hover:bg-gray-100 focus-visible:ring-gray-200",
  danger:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600",
};

const sizeClasses = {
  sm: "text-xs px-3 py-1.5",
  md: "text-sm px-4 py-2",
};

export default function Button({
  variant = "primary",
  size = "md",
  disabled = false,
  className,
  leftIcon,
  rightIcon,
  children,
  ...rest
}) {
  let classname = clsx(
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    className
  );
  if(disabled) {
    classname = clsx(classname, 'opacity-60 cursor-not-allowed  bg-gray-100 text-gray-400');
  }
  return (
    <button
      disabled={disabled}
      className={classname}
      {...rest}
    >
      {leftIcon && <span className="mr-2 flex items-center">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="ml-2 flex items-center">{rightIcon}</span>}
    </button>
  );
}


