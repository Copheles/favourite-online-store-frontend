import { Select } from "@/components/ui/select";
import { posFilterControlClassName } from "@/components/shared/pos/PosToolbar";
import { cn } from "@/lib/utils";

export function PosFilterSelect<T extends string>({
  value,
  options,
  onChange,
  getLabel,
  ariaLabel,
  className,
  disabled,
}: {
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  getLabel: (value: T) => string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <Select
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as T)}
      className={cn(
        "h-10 w-full sm:w-48 sm:shrink-0",
        posFilterControlClassName,
        className,
      )}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {getLabel(option)}
        </option>
      ))}
    </Select>
  );
}
