import { Skeleton } from "@/components/ui/skeleton"

export function AdminTableSkeleton({ columns = 5 }: { columns?: number }) {
  const columnCount = Math.max(2, columns)

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading records"
      className="-m-4 min-w-0 space-y-6 p-3 sm:-m-6 sm:p-4 md:p-6 lg:-m-8 lg:p-6"
    >
      <Skeleton className="h-8 w-56" />
      <div className="overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
        <div className="flex flex-col gap-3 border-b border-[#c7ad78]/25 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-10 w-full max-w-sm" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div
              className="grid gap-4 border-b border-[#c7ad78]/25 bg-[#f7f2e8] p-4"
              style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: columnCount }, (_, index) => (
                <Skeleton key={index} className="h-4 w-3/4" />
              ))}
            </div>
            {Array.from({ length: 6 }, (_, row) => (
              <div
                key={row}
                className="grid gap-4 border-b border-[#c7ad78]/15 p-4 last:border-0"
                style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: columnCount }, (_, column) => (
                  <Skeleton
                    key={column}
                    className={column === 0 ? "h-5 w-4/5" : "h-4 w-2/3"}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminFormSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading form"
      className="-m-4 p-3 sm:-m-6 sm:p-4 md:p-6 lg:-m-8 lg:p-6"
    >
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <Skeleton className="h-8 w-48" />
        {[0, 1, 2].map((section) => (
          <section
            key={section}
            className="space-y-5 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5 sm:p-6"
          >
            <Skeleton className="h-6 w-40" />
            <div className="grid gap-5 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, field) => (
                <div key={field} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
