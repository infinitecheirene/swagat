"use client"

import ApplicationErrorScreen from "@/components/ui/application-error-screen"

export default function ApplicationRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return <ApplicationErrorScreen error={error} reset={reset} />
}
