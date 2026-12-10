import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

interface FormTextareaFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder?: string;
  rows?: number;
  className?: string;
  labelClassName?: string;
  controlClassName?: string;
  maxLength?: number;
  showLengthCounter?: boolean;
}

export function FormTextareaField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  rows = 3,
  className,
  labelClassName,
  controlClassName,
  maxLength,
  showLengthCounter = false,
}: FormTextareaFieldProps<T>) {
  const { t } = useTranslation();

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const value = typeof field.value === "string" ? field.value : "";
        return (
          <FormItem className={className}>
            <div className="flex items-end justify-between gap-2">
              <FormLabel
                className={cn(
                  "text-xs font-semibold text-muted-foreground",
                  labelClassName,
                )}
              >
                {label}
              </FormLabel>
              {showLengthCounter && maxLength !== undefined ? (
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {t("pos.sale.orderNotesCounter", {
                    count: value.length,
                    max: maxLength,
                  })}
                </span>
              ) : null}
            </div>
            <FormControl>
              <Textarea
                rows={rows}
                placeholder={placeholder}
                className={controlClassName}
                maxLength={maxLength}
                {...field}
                value={value}
              />
            </FormControl>
            <FormMessage className="text-xs" />
          </FormItem>
        );
      }}
    />
  );
}
