import { Skeleton } from '@/components/ui/skeleton';

/**
 * Placeholder shown while the server read of the visitor's saved state for the
 * detail page is still streaming. No client code, so a server component can
 * render it.
 */
export function OpportunitySavedSkeleton() {
  return <Skeleton className="h-12 w-32 rounded-md" />;
}
