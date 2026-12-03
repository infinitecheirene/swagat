"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = (props: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      position="top-right"
      duration={4000}
      closeButton
      richColors
      theme="light"
      style={
        {
          "--normal-bg": "#fffdf8",
          "--normal-text": "#370a06",
          "--normal-border": "rgba(199, 173, 120, 0.5)",
          "--success-bg": "#f3e8d6",
          "--success-text": "#370a06",
          "--success-border": "rgba(199, 173, 120, 0.65)",
          "--error-bg": "#f8e9e4",
          "--error-text": "#54170f",
          "--error-border": "rgba(155, 85, 45, 0.45)",
          "--warning-bg": "#fbf3df",
          "--warning-text": "#54170f",
          "--warning-border": "rgba(199, 173, 120, 0.65)",
          "--info-bg": "#f3e8d6",
          "--info-text": "#370a06",
          "--info-border": "rgba(199, 173, 120, 0.5)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
