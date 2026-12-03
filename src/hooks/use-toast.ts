"use client"

import type React from "react"
import { toast as sonnerToast } from "sonner"
import { getUserFriendlyErrorMessage } from "@/lib/errors"

type ToastVariant = "default" | "destructive" | "success" | "warning" | "info"
type SonnerOptions = NonNullable<Parameters<typeof sonnerToast.success>[1]>
type ToastAction = NonNullable<SonnerOptions["action"]> | { label: React.ReactNode; onClick: () => void }
type ToastCallOptions = {
  id?: string | number
  description?: React.ReactNode | (() => React.ReactNode)
  duration?: number
  action?: ToastAction
}

export type ToastOptions = {
  title?: React.ReactNode
  description?: React.ReactNode
  variant?: ToastVariant
  duration?: number
  id?: string | number
  action?: ToastAction
}

function optionsForToast(options: ToastCallOptions): Pick<ToastOptions, "id" | "description" | "duration" | "action"> {
  return {
    ...options,
    description: typeof options.description === "function" ? options.description() : options.description,
  }
}

function showToast(
  options: ToastOptions,
  kind?: ToastVariant | "loading",
  forcedId?: string | number,
) {
  const variant = options.variant ?? "default"
  const type = kind ?? variant
  const title =
    variant === "destructive" && typeof options.title === "string"
      ? getUserFriendlyErrorMessage(options.title, "We couldn’t complete the request. Please try again.")
      : options.title
  const description =
    variant === "destructive" && typeof options.description === "string"
      ? getUserFriendlyErrorMessage(options.description, "Please try again.")
      : options.description
  const message = title ?? description ?? ""
  const duplicateKey =
    typeof message === "string"
      ? `swagat:${type}:${message}:${typeof description === "string" ? description : ""}`
      : undefined
  const id = forcedId ?? options.id ?? duplicateKey
  const toastOptions = {
    id,
    description: title ? description : undefined,
    duration: options.duration ?? (type === "loading" ? Number.POSITIVE_INFINITY : 4000),
    action: options.action,
  }

  switch (type) {
    case "destructive":
      return sonnerToast.error(message, toastOptions)
    case "success":
      return sonnerToast.success(message, toastOptions)
    case "warning":
      return sonnerToast.warning(message, toastOptions)
    case "info":
      return sonnerToast.info(message, toastOptions)
    case "loading":
      return sonnerToast.loading(message, toastOptions)
    default:
      return sonnerToast(message, toastOptions)
  }
}

type ToastController = {
  id: string | number
  dismiss: () => void
  update: (options: ToastOptions) => void
}

type ToastFunction = {
  (options: ToastOptions): ToastController
  success: (message: React.ReactNode, options?: ToastCallOptions) => string | number
  error: (message: React.ReactNode, options?: ToastCallOptions) => string | number
  warning: (message: React.ReactNode, options?: ToastCallOptions) => string | number
  info: (message: React.ReactNode, options?: ToastCallOptions) => string | number
  loading: (message: React.ReactNode, options?: ToastCallOptions) => string | number
  dismiss: (id?: string | number) => void
}

export const toast: ToastFunction = Object.assign(
  (options: ToastOptions): ToastController => {
    const id = showToast(options)
    return {
      id,
      dismiss: () => sonnerToast.dismiss(id),
      update: (nextOptions: ToastOptions) => showToast({ ...options, ...nextOptions }, undefined, id),
    }
  },
  {
  success: (message: React.ReactNode, options: ToastCallOptions = {}) =>
    showToast({ ...optionsForToast(options), title: message, variant: "success" }, "success"),
  error: (message: React.ReactNode, options: ToastCallOptions = {}) =>
    showToast({ ...optionsForToast(options), title: message, variant: "destructive" }, "destructive"),
  warning: (message: React.ReactNode, options: ToastCallOptions = {}) =>
    showToast({ ...optionsForToast(options), title: message, variant: "warning" }, "warning"),
  info: (message: React.ReactNode, options: ToastCallOptions = {}) =>
    showToast({ ...optionsForToast(options), title: message, variant: "info" }, "info"),
  loading: (message: React.ReactNode, options: ToastCallOptions = {}) =>
    showToast({ ...optionsForToast(options), title: message }, "loading"),
  dismiss: (id?: string | number) => sonnerToast.dismiss(id),
  },
)

export function useToast() {
  return {
    toast,
    dismiss: (id?: string | number) => sonnerToast.dismiss(id),
  }
}
