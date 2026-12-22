import { Loader2, UtensilsCrossed } from "lucide-react";

export default function Loading() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-[60vh] flex-1 items-center justify-center bg-background px-4 py-16 sm:px-6"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card px-6 py-10 text-center shadow-card sm:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 size-44 rounded-full bg-accent/40 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 size-44 rounded-full bg-primary/10 blur-2xl"
        />

        <div className="relative flex flex-col items-center gap-5">
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <UtensilsCrossed className="size-6" aria-hidden="true" />
            </span>
            <span className="relative flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/15">
              <Loader2
                className="size-5 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              Setting the table&hellip;
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Loading fresh menus and details for you.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="flex items-center gap-1.5"
          >
            <span className="size-2 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.3s] motion-reduce:animate-none" />
            <span className="size-2 animate-bounce rounded-full bg-primary/50 [animation-delay:-0.15s] motion-reduce:animate-none" />
            <span className="size-2 animate-bounce rounded-full bg-primary/30 motion-reduce:animate-none" />
          </div>

          <span className="sr-only">Loading page content. Please wait.</span>
        </div>
      </div>
    </main>
  );
}
