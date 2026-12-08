import { Skeleton } from '@/components/ui/skeleton';

/** Loading skeleton for the Home page: hero, shortcuts, then listing cards. */
export default function HomeLoading() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-24">
      <Skeleton className="h-12 w-full max-w-[18ch] rounded-md" />
      <Skeleton className="mt-3 h-12 w-full max-w-[14ch] rounded-md" />
      <Skeleton className="mt-5 h-6 w-full max-w-[52ch]" />
      <Skeleton className="mt-7 h-14 w-full max-w-2xl rounded-md" />
      <div className="mt-4 flex gap-3">
        <Skeleton className="h-11 w-40 rounded-md" />
        <Skeleton className="h-11 w-44 rounded-md" />
      </div>
      <Skeleton className="mt-10 h-4 w-32" />
      <div className="mt-3 flex flex-wrap gap-2">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <Skeleton key={index} className="h-10 w-32 rounded-full" />
        ))}
      </div>

      <Skeleton className="mt-12 h-8 w-56 rounded-md" />
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-72 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
