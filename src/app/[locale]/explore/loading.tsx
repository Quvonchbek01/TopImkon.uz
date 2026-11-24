import { Skeleton } from '@/components/ui/skeleton';

/**
 * Loading state for the Explore list (DESIGN.md section 6.11): the same
 * three-column card grid as the loaded page, so the layout does not jump.
 */
export default function ExploreLoading() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-4 h-5 w-full max-w-xl" />
      <Skeleton className="mt-6 h-4 w-32" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="mt-4 h-5 w-11/12" />
            <Skeleton className="mt-2 h-5 w-2/3" />
            <div className="mt-4 flex gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-4 w-1/2" />
            <div className="mt-6 flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
