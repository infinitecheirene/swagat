import type { Metadata } from "next"
import type { CSSProperties, ReactNode } from "react"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AdminSidebar } from "@/components/admin/sidebar"
import AdminHeader from "@/components/admin/header"

export const metadata: Metadata = {
    title: {
        default: "Admin | Swagat at Rada",
        template: "%s | Swagat Admin",
    },
}

export default function AdminLayout({ children }: { children: ReactNode }) {
    return (
        <SidebarProvider
            style={
                {
                    "--sidebar-width": "260px",
                    "--sidebar-width-icon": "72px",
                } as CSSProperties
            }
        >
            <AdminSidebar />
            <SidebarInset className="min-w-0 overflow-x-clip bg-[#f7f2e8]">
                <AdminHeader />
                <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
            </SidebarInset>
        </SidebarProvider>
    )
}