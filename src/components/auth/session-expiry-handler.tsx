"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"
import { useAuthStore } from "@/store/authStore"

export default function SessionExpiryHandler() {
  const pathname = usePathname()
  const router = useRouter()
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
  const logout = useAuthStore((state) => state.logout)

  useEffect(() => {
    const handleSessionExpired = () => {
      if (!isLoggedIn || pathname === "/login" || pathname === "/register") return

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
