import { TaskCardSkeleton } from '@/components/business/TaskCard';

export default function Loading() {
  return (
    <div>
      <div className="mb-4 h-8 w-32 animate-pulse rounded-lg bg-ink-200" />
      <div className="mb-4 flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-9 w-20 animate-pulse rounded-full bg-ink-200" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <TaskCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
