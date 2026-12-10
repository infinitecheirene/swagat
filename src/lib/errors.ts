export type ValidationErrors = Record<string, string[]>

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly validationErrors: ValidationErrors = {}
  ) {
    super(message)
    this.name = "ApiError"
  }
}

function messageForStatus(status: number): string | null {
  if (status === 400) return "Please review the information and try again."
  if (status === 401) return "Your session has expired. Please sign in again."
  if (status === 403) return "You don’t have permission to complete this action."
  if (status === 404) return "The requested information could not be found."
  if (status === 408 || status === 504) return "The request timed out. Please try again."
  if (status === 409) return "This information has changed. Refresh and try again."
  if (status === 422) return "Please check the information and try again."
  if (status === 429) return "Too many requests. Please wait a moment and try again."
  if (status >= 500) return "The service is temporarily unavailable. Please try again."
  return null
}

function statusFromMessage(message: string): number | null {
  const statusMatch = message.match(/(?:request failed\s*\(|\bHTTP\s+)(\d{3})\)?/i)
  return statusMatch ? Number(statusMatch[1]) : null
}

function isSafeMessage(message: string) {
  return (
    message.length <= 180 &&
    !/\b(sql|exception|stack trace|traceback|database|internal server error)\b/i.test(message)
  )
}

export function getUserFriendlyErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "string") {
    if (/failed to fetch|network|load failed/i.test(error)) {
      return "Unable to connect. Check your connection and try again."
    }

    const status = statusFromMessage(error)
    if (status !== null) return messageForStatus(status) ?? fallback

    return isSafeMessage(error) ? error : fallback
  }

  if (error instanceof ApiError) {
    if (error.status === 0) return "Unable to connect. Check your connection and try again."
    const statusMessage = messageForStatus(error.status)
    if (statusMessage && error.status !== 400 && error.status !== 422) return statusMessage
    if (error.status === 400 || error.status === 422) {
      return isSafeMessage(error.message) && error.message
        ? error.message
        : statusMessage ?? fallback
    }
    return isSafeMessage(error.message) && error.message ? error.message : fallback
  }

  if (error instanceof Error) {
    if (/failed to fetch|network|load failed/i.test(error.message)) {
      return "Unable to connect. Check your connection and try again."
    }

    const status = statusFromMessage(error.message)
    if (status !== null) return messageForStatus(status) ?? fallback

    return isSafeMessage(error.message) && error.message ? error.message : fallback
  }

  return fallback
}
