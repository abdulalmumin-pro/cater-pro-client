import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps extends Omit<ComponentProps<"div">, "title"> {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  headingLevel?: "h1" | "h2" | "h3";
  action?: ReactNode;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  headingLevel = "h2",
  action,
  className,
  ...props
}: SectionHeadingProps) {
  const Heading = headingLevel;
  const centered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        centered ? "items-center text-center" : "items-start text-left",
        action && !centered && "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "flex max-w-2xl flex-col gap-2",
          centered && "items-center",
        )}
      >
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            {eyebrow}
          </p>
        )}
        <Heading
          className={cn(
            "font-heading font-semibold tracking-tight text-foreground",
            headingLevel === "h1"
              ? "text-3xl sm:text-4xl lg:text-5xl"
              : headingLevel === "h2"
                ? "text-2xl sm:text-3xl"
                : "text-xl sm:text-2xl",
          )}
        >
          {title}
        </Heading>
        {description && (
          <p className="text-base leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
