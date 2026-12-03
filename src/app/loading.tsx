import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page content"
      className="min-h-[60vh] bg-[#170503] px-4 pb-16 pt-28 text-white sm:pt-32"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-8 space-y-3">
          <Skeleton className="h-10 w-2/3 max-w-sm bg-white/[0.08]" />
          <Skeleton className="h-4 w-full max-w-md bg-white/[0.06]" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <section key={item} className="space-y-4 rounded-xl border border-white/10 bg-[#1D1B14] p-5">
              <Skeleton className="h-32 w-full bg-white/[0.06]" />
              <Skeleton className="h-6 w-2/3 bg-white/[0.08]" />
              <Skeleton className="h-4 w-full bg-white/[0.06]" />
              <Skeleton className="h-4 w-4/5 bg-white/[0.06]" />
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
