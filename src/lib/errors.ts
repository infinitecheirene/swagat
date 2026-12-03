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

    const statusMatch = error.match(/(?:request failed\s*\(|\bHTTP\s+)(\d{3})\)?/i)
    if (statusMatch) {
      const status = Number(statusMatch[1])
      if (status === 401) return "Your session has expired. Please sign in again."
      if (status === 403) return "You don’t have permission to complete this action."
      if (status === 404) return "The requested information could not be found."
      if (status >= 500) return "The service is temporarily unavailable. Please try again."
    }

    return isSafeMessage(error) ? error : fallback
  }

  if (error instanceof ApiError) {
    if (error.status === 0) return "Unable to connect. Check your connection and try again."
    if (error.status === 401) return "Your session has expired. Please sign in again."
    if (error.status === 403) return "You don’t have permission to complete this action."
    if (error.status === 404) return "The requested information could not be found."
    if (error.status === 422) {
      return isSafeMessage(error.message) && error.message ? error.message : "Please check the information and try again."
    }
    if (error.status >= 500) return "The service is temporarily unavailable. Please try again."
    return isSafeMessage(error.message) && error.message ? error.message : fallback
  }

  if (error instanceof Error) {
    if (/failed to fetch|network|load failed/i.test(error.message)) {
      return "Unable to connect. Check your connection and try again."
    }

    const statusMatch = error.message.match(/request failed\s*\((\d{3})\)/i)
    if (statusMatch) {
      const status = Number(statusMatch[1])
      if (status === 401) return "Your session has expired. Please sign in again."
      if (status === 403) return "You don’t have permission to complete this action."
      if (status === 404) return "The requested information could not be found."
      if (status >= 500) return "The service is temporarily unavailable. Please try again."
    }

    return isSafeMessage(error.message) && error.message ? error.message : fallback
  }

  return fallback
}
