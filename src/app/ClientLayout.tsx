"use client"

import type React from "react"
import { useEffect } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import Footer from "@/components/layout/footer"
import { usePathname } from "next/navigation"
import FloatingSocialMedia from "@/components/FloatingSocialMedia"
import CustomerServiceChatbot from "@/components/CustomerServiceChatbot"
import { useAuthStore } from "@/store/authStore"

const queryClient = new QueryClient()

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const showHeader = pathname !== "/login" && pathname !== "/register"
  
  // Initialize auth from storage on mount
  const initializeAuth = useAuthStore((state) => state.initializeAuth)

  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  return (
    <>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <div className="min-h-screen flex flex-col">
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <FloatingSocialMedia />
          <CustomerServiceChatbot />
        </TooltipProvider>
      </QueryClientProvider>
    </>
  )
}
