import { Skeleton } from '@/components/ui/skeleton';

/** Loading skeleton for the Explore page (DESIGN.md 6.11). */
export default function ExploreLoading() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="mt-2 h-5 w-full max-w-xl" />
      <Skeleton className="mt-6 h-14 w-full rounded-md" />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <div className="hidden gap-4 lg:flex lg:flex-col">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-28 rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton key={index} className="h-72 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
