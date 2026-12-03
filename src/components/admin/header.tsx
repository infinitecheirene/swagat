"use client"

import { LogOut } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useAuthStore } from "@/store/authStore"

const adminPageNames: Record<string, string> = {
    "/admin/dashboard": "Dashboard",
    "/admin/product": "Products",
    "/admin/order": "Orders",
    "/admin/users": "Users",
    "/admin/announcements": "Announcements",
    "/admin/blog": "Blog Posts",
    "/admin/testimonials": "Testimonials",
    "/admin/events": "Events",
    "/admin/chefs": "Chefs",
    "/admin/reservations": "Reservations",
    "/admin/inquiry": "Inquiries",
    "/admin/reports": "Reports",
    "/admin/settings": "Settings",
}

function getAdminPageName(pathname: string) {
    const path = pathname.replace(/\/+$/, "") || "/admin"

    if (adminPageNames[path]) return adminPageNames[path]
    if (/^\/admin\/product\/[^/]+$/.test(path)) return "Edit Product"
    if (/^\/admin\/order\/[^/]+\/edit$/.test(path)) return "Edit Order"

    return "Administration"
}

export default function AdminHeader() {
    const pathname = usePathname()
    const router = useRouter()
    const logout = useAuthStore((state) => state.logout)

    const handleLogout = () => {
        logout()
        router.replace("/login")
    }

    return (
        <header className="sticky top-0 z-20 flex h-16 w-full shrink-0 items-center gap-3 border-b border-[#c7ad78]/30 bg-[#fffdf8]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            {/* Opens the sidebar drawer on mobile; desktop uses the collapse button in the sidebar */}
            <SidebarTrigger className="-ml-1 text-[#370a06] hover:bg-[#c7ad78]/15 md:hidden" />

            <h1 className="min-w-0 flex-1 truncate font-serif text-lg font-semibold text-[#370a06] sm:text-xl">
                {getAdminPageName(pathname)}
            </h1>

            <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#370a06]/15 px-3 text-sm font-medium text-[#370a06] transition-colors hover:bg-[#370a06] hover:text-[#fffdf8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] focus-visible:ring-offset-2"
            >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
            </button>
        </header>
    )
}