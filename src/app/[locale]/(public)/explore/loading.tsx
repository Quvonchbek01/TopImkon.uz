import { Skeleton } from '@/components/ui/skeleton';

/** Loading skeleton for the temporary Stage 3 list. */
export default function ExploreLoading() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-4 h-5 w-full max-w-xl" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <div key={index} className="rounded-lg border border-border bg-card p-5 shadow-card">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="mt-4 h-5 w-11/12" />
            <Skeleton className="mt-2 h-5 w-2/3" />
            <Skeleton className="mt-4 h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
