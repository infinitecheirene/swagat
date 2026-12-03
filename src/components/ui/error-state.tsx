import { AlertCircle, RotateCcw } from "lucide-react"

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn’t complete your request. Please try again.",
  onRetry,
  retryLabel = "Try again",
}: {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <section
      role="alert"
      className="mx-auto flex w-full max-w-lg flex-col items-center rounded-xl border border-[#c7ad78]/35 bg-[#fffdf8] p-6 text-center text-[#370a06] shadow-sm sm:p-8"
    >
      <AlertCircle aria-hidden="true" className="h-8 w-8 text-[#9b552d]" />
      <h2 className="mt-3 font-serif text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-[#7a6350]">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#370a06] px-4 text-sm font-medium text-[#fffdf8] transition-colors hover:bg-[#54170f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] focus-visible:ring-offset-2"
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          {retryLabel}
        </button>
      )}
    </section>
  )
}
