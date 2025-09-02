
"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="p-4 space-y-4">
      {/* Consolidated View Skeleton */}
      <div className="flex flex-col gap-4 p-4 bg-primary/5 rounded-lg border">
        <div className="flex justify-between items-center mb-2">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-6 w-1/4" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-[150px] rounded-lg" />
            <Skeleton className="h-[350px] md:h-[150px] lg:h-auto rounded-lg" />
            <Skeleton className="h-[150px] rounded-lg" />
            <Skeleton className="h-[150px] rounded-lg" />
        </div>
      </div>

      {/* Current Phase Dashboard Skeleton */}
      <div className="flex flex-col gap-4">
        <div className="p-3 rounded-lg bg-primary/10 border">
          <div className="flex justify-between items-center">
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="h-7 w-1/4" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-[150px] rounded-lg" />
            ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            <Skeleton className="h-[350px] rounded-lg" />
            <Skeleton className="h-[350px] rounded-lg" />
        </div>
      </div>
    </div>
  );
}
