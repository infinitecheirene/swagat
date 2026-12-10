"use client"

import ApplicationErrorScreen from "@/components/ui/application-error-screen"

export default function ApplicationError({
    error,
    reset,
}: {
    error: Error & { digest?: string }
    reset: () => void
}) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-[#170503]">
                <ApplicationErrorScreen error={error} reset={reset} />
            </body>
        </html>
    )
}