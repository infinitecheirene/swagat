"use client"

import { useEffect } from "react"
import {
  Home,
  Package,
  Megaphone,
  Users,
  ShoppingCart,
  BarChart3,
  Settings,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChefHat,
  PanelLeft,
  type LucideIcon,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

type NavItem = {
  title: string
  icon: LucideIcon
  url?: string
  items?: { title: string; url: string }[]
}

const items: NavItem[] = [
  { title: "Dashboard", url: "/admin/dashboard", icon: Home },
  { title: "Products", url: "/admin/product", icon: Package },
  { title: "Orders", url: "/admin/order", icon: ShoppingCart },
  { title: "Reservations", url: "/admin/reservations", icon: CalendarDays },
  { title: "Users", url: "/admin/users", icon: Users },
  {
    title: "Content",
    icon: Megaphone,
    items: [
      { title: "Testimonials", url: "/admin/testimonials" },
      { title: "Events", url: "/admin/events" },
    ],
  },
  { title: "Reports", url: "/admin/reports", icon: BarChart3 },
  { title: "Settings", url: "/admin/settings", icon: Settings },
]

// In icon-only mode the button becomes a centered 44px square and the label is hidden.
const buttonClass = cn(
  "relative h-11 w-full gap-3 rounded-lg px-3 text-[13px] font-medium",
  "text-[#e9dfd0]/70 transition-colors duration-200",
  "hover:bg-white/[0.07] hover:text-[#fffaf1]",
  "data-[active=true]:bg-[#c7ad78]/[0.13] data-[active=true]:font-semibold data-[active=true]:text-[#f2d69b]",
  "before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-transparent",
  "data-[active=true]:before:bg-[#d5b77b]",
  "group-data-[collapsible=icon]:!size-11 group-data-[collapsible=icon]:!p-0",
  "group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:before:hidden"
)

const subButtonClass = cn(
  "h-9 rounded-md px-3 text-xs font-medium",
  "text-[#e9dfd0]/55 transition-colors",
  "hover:bg-white/[0.06] hover:text-white",
  "data-[active=true]:bg-white/[0.08] data-[active=true]:text-[#e6c88d]"
)

const iconClass = "h-[18px] w-[18px] shrink-0 text-[#c7ad78]"

export function AdminSidebar() {
  const pathname = usePathname()
  const { setOpenMobile, state, toggleSidebar } = useSidebar()
  const isCollapsed = state === "collapsed"

  const isActive = (url: string) => pathname === url || pathname.startsWith(`${url}/`)

  // Close the mobile drawer after navigating
  useEffect(() => {
    setOpenMobile(false)
  }, [pathname, setOpenMobile])

  return (
    <Sidebar
      collapsible="icon"
      className="border-r-0 [&>[data-sidebar=sidebar]]:bg-[#1a0806] [&>[data-sidebar=sidebar]]:text-[#f3e8d6]"
    >
      <div className="flex h-full min-h-0 flex-col border-r border-[#c7ad78]/15 bg-[#1a0806] text-[#f3e8d6]">
        {/* BRAND */}
        <SidebarHeader className="border-b border-[#c7ad78]/15 px-3 py-4">
          <div
            className={cn(
              "flex items-center",
              isCollapsed ? "flex-col gap-3" : "justify-between gap-2"
            )}
          >
            <div
              className={cn(
                "flex min-w-0 items-center gap-3 rounded-xl transition-colors hover:bg-white/[0.05]",
                isCollapsed ? "justify-center p-1" : "flex-1 px-2 py-2"
              )}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#c7ad78]/10">
                <Image
                  src="/swagat-logo.png"
                  alt="Swagat Logo"
                  width={40}
                  height={40}
                  priority
                  className="h-full w-full object-contain"
                />
              </div>

              {!isCollapsed && (
                <span className="min-w-0">
                  <span className="block truncate font-serif text-xl font-semibold tracking-wide text-[#fffaf1]">
                    Swagat
                  </span>
                  <span className="block truncate text-[15px] text-[#c7ad78]/70">
                    Admin Portal
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#c7ad78]/20 text-[#c7ad78] transition-colors hover:bg-[#c7ad78]/10 hover:text-[#f2d69b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7ad78]"
            >
              {isCollapsed ? (
                <PanelLeft className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>
        </SidebarHeader>


        {/* NAVIGATION */}
        <SidebarContent className="min-h-0 flex-1 overflow-x-hidden px-3 py-5">
          <SidebarGroup className="p-0">
            <SidebarGroupContent>
              <SidebarMenu className="gap-1.5">
                {items.map((item) => {
                  if (item.items) {
                    const childActive = item.items.some((sub) => isActive(sub.url))

                    return (
                      <Collapsible
                        key={item.title}
                        asChild
                        defaultOpen={childActive}
                        className="group/collapsible"
                      >
                        <SidebarMenuItem>
                          <CollapsibleTrigger asChild>
                            <SidebarMenuButton
                              tooltip={item.title}
                              className={cn(buttonClass, childActive && "bg-white/[0.05] text-[#e6c88d]")}
                            >
                              <item.icon className={iconClass} />
                              <span className="truncate group-data-[collapsible=icon]:hidden text-[15px]">{item.title}</span>
                              <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-[#c7ad78] transition-transform duration-200 group-data-[collapsible=icon]:hidden group-data-[state=open]/collapsible:rotate-180" />
                            </SidebarMenuButton>
                          </CollapsibleTrigger>

                          <CollapsibleContent>
                            <SidebarMenuSub className="ml-5 mt-1.5 border-l border-[#c7ad78]/20 pl-3">
                              {item.items.map((subItem) => (
                                <SidebarMenuSubItem key={subItem.url}>
                                  <SidebarMenuSubButton
                                    asChild
                                    isActive={isActive(subItem.url)}
                                    className={subButtonClass}
                                  >
                                    <Link href={subItem.url}>
                                      <span className="truncate text-[15px]">{subItem.title}</span>
                                    </Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        </SidebarMenuItem>
                      </Collapsible>
                    )
                  }

                  const url = item.url!

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild isActive={isActive(url)} tooltip={item.title} className={buttonClass}>
                        <Link href={url}>
                          <item.icon className={iconClass} />
                          <span className="truncate group-data-[collapsible=icon]:hidden text-[15px]">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </div>
    </Sidebar>
  )
}