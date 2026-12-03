"use client"

import type React from "react"
import { toast as sonnerToast } from "sonner"
import type { ToastActionElement } from "@/components/ui/toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"

export type ToastOptions = {
  title?: React.ReactNode
  description?: React.ReactNode
  variant?: "default" | "destructive" | "success" | "warning" | "info"
  duration?: number
  id?: string | number
  action?: ToastActionElement
}

function showToast(options: ToastOptions, id?: string | number) {
  const {
    title,
    description,
    variant = "default",
    duration = 4000,
    action,
  } = options
  const message = title ?? description ?? ""
  const safeDescription =
    variant === "destructive" && typeof description === "string"
      ? getUserFriendlyErrorMessage(description, "Please try again.")
      : description
  const duplicateKey =
    typeof title === "string"
      ? `swagat:${variant}:${title}:${typeof description === "string" ? description : ""}`
      : undefined

  const sonnerAction = action
    ? {
        label: action.props.children,
        onClick: action.props.onClick ?? (() => undefined),
      }
    : undefined

  const toastOptions = {
    id: id ?? options.id ?? duplicateKey,
    description: title ? safeDescription : undefined,
    duration,
    action: sonnerAction,
  }

  switch (variant) {
    case "destructive":
      return sonnerToast.error(message, toastOptions)
    case "success":
      return sonnerToast.success(message, toastOptions)
    case "warning":
      return sonnerToast.warning(message, toastOptions)
    case "info":
      return sonnerToast.info(message, toastOptions)
    default:
      return sonnerToast(message, toastOptions)
  }
}

export function toast(options: ToastOptions) {
  const id = showToast(options)

  return {
    id,
    dismiss: () => sonnerToast.dismiss(id),
    update: (nextOptions: ToastOptions) => showToast(nextOptions, id),
  }
}

export function useToast() {
  return {
    toast,
    dismiss: (id?: string | number) => sonnerToast.dismiss(id),
  }
}
