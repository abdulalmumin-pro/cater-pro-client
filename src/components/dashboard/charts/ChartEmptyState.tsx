import { cn } from "@/lib/utils";

interface ChartEmptyStateProps {
  message: string;
  className?: string;
}

export function ChartEmptyState({ message, className }: ChartEmptyStateProps) {
  return (
    <div
      className={cn(
        "mt-5 flex h-60 items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 text-center text-sm text-muted-foreground",
        className,
      )}
    >
      {message}
    </div>
  );
}
