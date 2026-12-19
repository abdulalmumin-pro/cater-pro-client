import { Skeleton } from "@/components/shared/Skeleton";

export function PackagesGridSkeleton() {
  return (
    <ul
      aria-label="Loading catering packages"
      aria-busy="true"
      className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <li
          key={index}
          className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
        >
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="flex flex-1 flex-col p-5">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-3 h-4 w-1/3" />
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
