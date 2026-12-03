"use client"

import { useEffect, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "@/hooks/use-toast"
import { useAuthStore } from "@/store/authStore"

export default function SessionExpiryHandler() {
  const pathname = usePathname()
  const router = useRouter()
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
  const logout = useAuthStore((state) => state.logout)
  const hasHandledExpiry = useRef(false)

  useEffect(() => {
    if (isLoggedIn) hasHandledExpiry.current = false
  }, [isLoggedIn])

  useEffect(() => {
    const handleSessionExpired = () => {
      if (!isLoggedIn || hasHandledExpiry.current || pathname === "/login" || pathname === "/register") return

      hasHandledExpiry.current = true
      logout()
      toast.error("Your session has expired. Please sign in again.", {
        id: "session-expired",
      })
      router.replace("/login")
    }

    window.addEventListener("auth:session-expired", handleSessionExpired)
    return () => window.removeEventListener("auth:session-expired", handleSessionExpired)
  }, [isLoggedIn, logout, pathname, router])

  return null
}
