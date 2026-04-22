import { Skeleton } from '@/components/ui/skeleton';

export function MessageSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4 p-4">
      {Array.from({ length: count }).map((_, i) => {
        const isEven = i % 2 === 0;
        return (
          <div
            key={i}
            className={`flex ${isEven ? 'justify-start' : 'justify-end'} items-end gap-2`}
          >
            {isEven && <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />}
            <div className={`flex flex-col gap-1 ${isEven ? '' : 'items-end'}`}>
              <Skeleton
                className={`h-10 rounded-2xl ${
                  isEven ? 'w-48 rounded-bl-sm' : 'w-56 rounded-br-sm'
                }`}
              />
              <Skeleton className="w-16 h-3" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
