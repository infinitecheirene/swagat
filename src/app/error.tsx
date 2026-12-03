"use client"

import { useEffect } from "react"
import { ErrorState } from "@/components/ui/error-state"

export default function ApplicationError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Application route error", {
      name: error.name,
      digest: error.digest,
    })
  }, [error])

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-[#f7f2e8] p-4">
      <ErrorState
        title="We couldn’t load this page"
        description="An unexpected error occurred. Your information is safe; please try again."
        onRetry={reset}
      />
    </main>
  )
}
