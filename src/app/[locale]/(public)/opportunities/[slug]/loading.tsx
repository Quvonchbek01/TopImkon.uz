import { Skeleton } from '@/components/ui/skeleton';

/** Loading skeleton for an opportunity detail page: title, facts and body. */
export default function OpportunityLoading() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-10 w-full max-w-[26ch] rounded-md" />
      <Skeleton className="mt-2 h-5 w-56" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-20 rounded-lg" />
        ))}
      </div>
      <Skeleton className="mt-8 h-7 w-52" />
      <div className="mt-4 flex flex-col gap-2">
        {[0, 1, 2, 3, 4].map((index) => (
          <Skeleton key={index} className="h-4 w-full" />
        ))}
      </div>
      <Skeleton className="mt-8 h-11 w-44 rounded-md" />
    </div>
  );
}
