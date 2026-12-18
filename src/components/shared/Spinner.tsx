import type { ComponentProps } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const spinnerSizes = {
  sm: "size-4",
  md: "size-5",
  lg: "size-7",
} as const;

interface SpinnerProps extends ComponentProps<"span"> {
  size?: keyof typeof spinnerSizes;
  label?: string;
}

export function Spinner({
  size = "md",
  label = "Loading",
  className,
  ...props
}: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn("inline-flex items-center justify-center text-primary", className)}
      {...props}
    >
      <Loader2
        className={cn("animate-spin motion-reduce:animate-none", spinnerSizes[size])}
        aria-hidden="true"
      />
    </span>
  );
}
