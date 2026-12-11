"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import {
    CalendarDays,
    ChevronDown,
    FileDown,
    FileSpreadsheet,
    FileText,
    Loader2,
    Receipt,
    ShoppingBag,
    TrendingDown,
    TrendingUp,
    Users,
} from "lucide-react"
import type { DateRange } from "react-day-picker"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"
import {
    exportDashboardReport,
    type DashboardExportData,
    type DashboardExportFormat,
    type DashboardExportRange,
} from "@/lib/dashboard-export"

type AnalyticsData = DashboardExportData & {
    productsCount: number
    error?: string
    dateRange?: DashboardExportRange
}

/*
  Palette
  ink     #370a06  deep maroon (hero, primary buttons, text)
  wine    #54170f  secondary fills
  clay    #9b552d  accents
  gold    #c7ad78  borders, soft fills
  glow    #f2d69b  highlight on dark
  paper   #fffdf8  cards
*/

const statusColors: Record<string, string> = {
    delivered: "#54170f",
    preparing: "#c7ad78",
    confirmed: "#9b552d",
    ready: "#370a06",
    pending: "#d7c6a5",
    cancelled: "#9ca3af",
}

const tooltipStyle = {
    backgroundColor: "#fffdf8",
    border: "1px solid rgba(199,173,120,0.5)",
    borderRadius: 8,
    fontSize: 12,
    color: "#370a06",
}

const peso = (n: number) => `₱${(n || 0).toLocaleString("en-PH")}`

function dateInputValue(date: Date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
}

function dateFromInput(value: string) {
    if (!value) return undefined
    const [year, month, day] = value.split("-").map(Number)
    if (!year || !month || !day) return undefined
    return new Date(year, month - 1, day)
}

function formatDateRange(range: DashboardExportRange) {
    const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }
    return `${new Date(`${range.start}T00:00:00`).toLocaleDateString("en-US", options)} – ${new Date(`${range.end}T00:00:00`).toLocaleDateString("en-US", options)}`
}

function Panel({
    title,
    description,
    aside,
    children,
    className,
}: {
    title: string
    description?: string
    aside?: ReactNode
    children: ReactNode
    className?: string
}) {
    return (
        <section className={cn("min-w-0 rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5 sm:p-6", className)}>
            <header className="mb-5 flex items-start justify-between gap-4">
                <div>
                    <h2 className="font-serif text-lg font-semibold text-[#370a06]">{title}</h2>
                    {description && <p className="mt-0.5 text-sm text-[#7a6350]">{description}</p>}
                </div>
                {aside}
            </header>
            {children}
        </section>
    )
}

function Empty({ children, height = 160 }: { children: ReactNode; height?: number }) {
    return (
        <div className="flex items-center justify-center text-sm text-[#9b8068]" style={{ height }}>
            {children}
        </div>
    )
}

function DashboardSkeleton() {
    return (
        <div className="mx-auto w-full max-w-7xl animate-pulse space-y-6" aria-busy="true" aria-label="Loading dashboard">
            <div className="flex items-end justify-between">
                <div className="space-y-2">
                    <div className="h-8 w-56 rounded-md bg-[#c7ad78]/25" />
                    <div className="h-4 w-72 rounded-md bg-[#c7ad78]/20" />
                </div>
                <div className="hidden h-10 w-64 rounded-lg bg-[#c7ad78]/20 sm:block" />
            </div>
            <div className="h-72 rounded-2xl bg-[#370a06]/15" />
            <div className="h-28 rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8]" />
            <div className="grid gap-6 lg:grid-cols-12">
                <div className="h-96 rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8] lg:col-span-7" />
                <div className="h-96 rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8] lg:col-span-5" />
            </div>
        </div>
    )
}

export default function AdminDashboard() {
    const router = useRouter()
    const storeToken = useAuthStore((state) => state.token)
    const hasLoadedRef = useRef(false)
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [token, setToken] = useState<string | null>(null)
    const [authReady, setAuthReady] = useState(false)
    const [startDate, setStartDate] = useState("")
    const [endDate, setEndDate] = useState("")
    const [appliedRange, setAppliedRange] = useState<DashboardExportRange | null>(null)
    const [datePopoverOpen, setDatePopoverOpen] = useState(false)
    const [dateError, setDateError] = useState<string | null>(null)
    const [exporting, setExporting] = useState<DashboardExportFormat | null>(null)
    const [exportError, setExportError] = useState<string | null>(null)

    useEffect(() => {
        const end = new Date()
        const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 29)
        const range = { start: dateInputValue(start), end: dateInputValue(end) }
        setStartDate(range.start)
        setEndDate(range.end)
        setAppliedRange(range)
    }, [])

    useEffect(() => {
        const storedToken = storeToken || localStorage.getItem("auth_token")
        if (!storedToken) {
            router.replace("/login?redirect=/admin/dashboard")
            return
        }

        setToken(storedToken)
        setAuthReady(true)
    }, [router, storeToken])

    useEffect(() => {
        if (!authReady || !token || !appliedRange) return

        const controller = new AbortController()

        const fetchAnalytics = async () => {
            try {
                if (hasLoadedRef.current) setRefreshing(true)
                else setLoading(true)
                setError(null)

                const params = new URLSearchParams({
                    start_date: appliedRange.start,
                    end_date: appliedRange.end,
                })
                const response = await fetch(`/api/dashboard?${params.toString()}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json",
                    },
                    cache: "no-store",
                    signal: controller.signal,
                })
                if (!response.ok) {
                    if (response.status === 401) {
                        localStorage.removeItem("auth_token")
                        router.replace("/login?redirect=/admin/dashboard")
                        return
                    }
                    const result = await response.json().catch(() => null)
                    throw new Error(result?.message || `Request failed (${response.status})`)
                }

                const data = await response.json()
                if (!data.success || !data.data) throw new Error(data.message || "Failed to fetch analytics")

                setAnalytics(data.data)
                hasLoadedRef.current = true
            } catch (err) {
                if (controller.signal.aborted) return
                setError(err instanceof Error ? err.message : "Unknown error occurred")
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                    setRefreshing(false)
                }
            }
        }

        fetchAnalytics()
        return () => controller.abort()
    }, [appliedRange, authReady, router, token])

    if (loading) return <DashboardSkeleton />

    if (error || !analytics) {
        return (
            <div className="mx-auto flex w-full max-w-md flex-col items-center rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8] p-8 text-center">
                <h2 className="font-serif text-xl font-semibold text-[#370a06]">Couldn’t load the dashboard</h2>
                <p className="mt-2 text-sm text-[#7a6350]">{error || "No data was returned."}</p>
                <p className="mt-1 text-sm text-[#7a6350]">Check that your API is running, then try again.</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#370a06] px-5 text-sm font-medium text-[#fffdf8] transition-colors hover:bg-[#54170f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] focus-visible:ring-offset-2"
                >
                    Try again
                </button>
            </div>
        )
    }

    const k = analytics.keyMetrics
    const hasOrders = !!k && k.totalOrders > 0
    const growth = Number((k?.growthRate || 0).toFixed(1))
    const busy = refreshing || exporting !== null

    const handleApplyDates = () => {
        if (!startDate || !endDate || endDate < startDate) {
            setDateError("Choose a valid start and end date.")
            return
        }

        setDateError(null)
        setAppliedRange({ start: startDate, end: endDate })
        setDatePopoverOpen(false)
    }

    const handleExport = async (format: DashboardExportFormat) => {
        if (!appliedRange || refreshing || exporting) return

        setExporting(format)
        setExportError(null)
        try {
            await exportDashboardReport(format, analytics, appliedRange)
        } catch (exportFailure) {
            setExportError(exportFailure instanceof Error ? exportFailure.message : "The report could not be exported.")
        } finally {
            setExporting(null)
        }
    }

    const exportOptions: { format: DashboardExportFormat; label: string; icon: typeof FileDown }[] = [
        { format: "pdf", label: "PDF", icon: FileDown },
        { format: "word", label: "Word", icon: FileText },
        { format: "excel", label: "Excel", icon: FileSpreadsheet },
    ]
    const selectedCalendarRange: DateRange | undefined = dateFromInput(startDate)
        ? { from: dateFromInput(startDate), to: dateFromInput(endDate) }
        : undefined

    /* Title + toolbar, shared by the empty and populated states */
    const header = (
        <header className="space-y-3">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                    <h2 className="font-serif text-2xl font-semibold text-[#370a06] sm:text-3xl">Restaurant overview</h2>
                    <p className="mt-1 flex items-center gap-2 text-sm text-[#7a6350]">
                        <span>
                            {appliedRange ? formatDateRange(appliedRange) : "Choose a reporting period"}
                        </span>
                        {refreshing && (
                            <span className="inline-flex items-center gap-1.5 text-[#9b552d]" role="status">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                Updating
                            </span>
                        )}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
                        <PopoverTrigger asChild>
                            <button
                                type="button"
                                disabled={refreshing}
                                aria-label="Select dashboard date range"
                                className="inline-flex h-10 min-w-0 flex-1 items-center justify-between gap-3 rounded-lg border border-[#c7ad78]/50 bg-[#fffdf8] px-3 text-sm font-medium text-[#370a06] transition-colors hover:bg-[#c7ad78]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:min-w-64"
                            >
                                <span className="inline-flex min-w-0 items-center gap-2">
                                    <CalendarDays className="h-4 w-4 shrink-0 text-[#9b8068]" aria-hidden="true" />
                                    <span className="truncate">
                                        {startDate && endDate
                                            ? formatDateRange({ start: startDate, end: endDate })
                                            : "Select date range"}
                                    </span>
                                </span>
                                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                            </button>
                        </PopoverTrigger>
                        <PopoverContent align="start" className="border-[#c7ad78]/40 bg-[#fffdf8] p-0 text-[#370a06]">
                            <Calendar
                                mode="range"
                                selected={selectedCalendarRange}
                                onSelect={(range) => {
                                    setStartDate(range?.from ? dateInputValue(range.from) : "")
                                    setEndDate(range?.to ? dateInputValue(range.to) : "")
                                    setDateError(null)
                                }}
                                defaultMonth={dateFromInput(startDate)}
                                numberOfMonths={1}
                                className="rounded-md"
                            />
                            <div className="flex items-center justify-between gap-3 border-t border-[#c7ad78]/25 p-3">
                                <p className={cn("min-w-0 text-xs", dateError ? "text-rose-700" : "text-[#7a6350]")}>
                                    {dateError ||
                                        (startDate && endDate
                                            ? formatDateRange({ start: startDate, end: endDate })
                                            : "Select a start and end date.")}
                                </p>
                                <button
                                    type="button"
                                    onClick={handleApplyDates}
                                    disabled={refreshing}
                                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#370a06] px-3 text-sm font-medium text-[#fffdf8] transition-colors hover:bg-[#54170f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Apply dates
                                </button>
                            </div>
                        </PopoverContent>
                    </Popover>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                disabled={busy}
                                aria-label="Export dashboard report"
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#370a06] px-4 text-sm font-medium text-[#fffdf8] transition-colors hover:bg-[#54170f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {exporting ? (
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                    <FileDown className="h-4 w-4" aria-hidden="true" />
                                )}
                                Export
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06]">
                            <DropdownMenuLabel>Export report as</DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-[#c7ad78]/30" />
                            {exportOptions.map(({ format, label, icon: Icon }) => (
                                <DropdownMenuItem
                                    key={format}
                                    disabled={busy}
                                    onSelect={() => void handleExport(format)}
                                    className="focus:bg-[#c7ad78]/20 focus:text-[#370a06]"
                                >
                                    {exporting === format ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                    )}
                                    {exporting === format ? `Preparing ${label}...` : label}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {exportError && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {exportError}
                </p>
            )}
        </header>
    )

    if (!hasOrders) {
        return (
            <div className="mx-auto w-full max-w-7xl space-y-6">
                {header}
                <Panel
                    title="No orders in this period"
                    description={
                        appliedRange
                            ? `No orders were placed between ${formatDateRange(appliedRange)}.`
                            : "Analytics appear here once orders come in."
                    }
                >
                    <p className="text-sm text-[#7a6350]">Choose a different date range to view other activity.</p>
                    {analytics.productsCount > 0 && (
                        <p className="mt-4 rounded-lg border border-[#c7ad78]/40 bg-[#f7f2e8] px-4 py-3 text-sm text-[#370a06]">
                            {analytics.productsCount} products are in your menu and ready to order.
                        </p>
                    )}
                </Panel>
            </div>
        )
    }

    const statusTotal = (analytics.orderStatusData ?? []).reduce((sum, s) => sum + s.count, 0)
    const topRevenue = Math.max(1, ...(analytics.popularProducts ?? []).map((p) => p.revenue))
    const categories = [...(analytics.categoryData ?? [])].sort((a, b) => b.revenue - a.revenue)
    const categoryTotal = categories.reduce((sum, c) => sum + c.revenue, 0) || 1
    const topCategory = Math.max(1, ...categories.map((c) => c.revenue))

    const secondaryMetrics = [
        { label: "Orders", value: (k.totalOrders || 0).toLocaleString(), note: "In the selected period", icon: ShoppingBag },
        { label: "Average order", value: peso(k.averageOrderValue), note: "Revenue per order", icon: Receipt },
        { label: "Customers", value: (k.totalCustomers || 0).toLocaleString(), note: "Unique customers", icon: Users },
    ]

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6">
            {header}

            <div
                aria-busy={refreshing}
                className={cn("space-y-6 transition-opacity", refreshing && "pointer-events-none opacity-60")}
            >
                {/* HERO: revenue figure and its trend share one dark surface */}
                <section
                    aria-label="Revenue"
                    className="grid gap-6 overflow-hidden rounded-2xl bg-[#370a06] p-5 text-[#f3e8d6] sm:p-8 lg:grid-cols-12 lg:gap-10"
                >
                    <div className="flex flex-col justify-between gap-6 lg:col-span-4">
                        <div>
                            <p className="text-sm text-[#e9dfd0]/70">Total revenue</p>
                            <p className="mt-3 font-serif text-4xl font-semibold leading-none text-[#f2d69b] sm:text-5xl">
                                {peso(k.totalRevenue)}
                            </p>
                        </div>

                        <p
                            className={cn(
                                "inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium",
                                growth >= 0 ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-400/15 text-rose-300",
                            )}
                        >
                            {growth >= 0 ? (
                                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                            ) : (
                                <TrendingDown className="h-4 w-4" aria-hidden="true" />
                            )}
                            {growth >= 0 ? "+" : "−"}
                            {Math.abs(growth)}%
                            <span className="font-normal text-[#e9dfd0]/70">vs previous period</span>
                        </p>
                    </div>

                    <div className="min-w-0 lg:col-span-8">
                        {analytics.revenueData?.length > 0 ? (
                            <div
                                className="h-56 w-full sm:h-64"
                                role="img"
                                aria-label="Daily revenue for the selected period"
                            >
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={analytics.revenueData} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#f2d69b" stopOpacity={0.4} />
                                                <stop offset="100%" stopColor="#f2d69b" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid vertical={false} stroke="rgba(243,232,214,0.12)" />
                                        <XAxis
                                            dataKey="date"
                                            tickLine={false}
                                            axisLine={false}
                                            minTickGap={32}
                                            tick={{ fill: "rgba(243,232,214,0.6)", fontSize: 12 }}
                                        />
                                        <Tooltip
                                            contentStyle={tooltipStyle}
                                            cursor={{ stroke: "rgba(242,214,155,0.4)" }}
                                            formatter={(v) => [peso(Number(v)), "Revenue"]}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="revenue"
                                            stroke="#f2d69b"
                                            strokeWidth={2}
                                            fill="url(#revFill)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="flex h-56 items-center justify-center text-sm text-[#e9dfd0]/60 sm:h-64">
                                No revenue data yet
                            </div>
                        )}
                    </div>
                </section>

                {/* SECONDARY METRICS */}
                <section
                    aria-label="Key metrics"
                    className="grid divide-y divide-[#c7ad78]/25 rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
                >
                    {secondaryMetrics.map(({ label, value, note, icon: Icon }) => (
                        <div key={label} className="flex items-center gap-4 p-5 sm:p-6">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#c7ad78]/20 text-[#54170f]">
                                <Icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm text-[#7a6350]">{label}</p>
                                <p className="font-serif text-2xl font-semibold text-[#370a06]">{value}</p>
                                <p className="text-xs text-[#9b8068]">{note}</p>
                            </div>
                        </div>
                    ))}
                </section>

                <div className="grid gap-6 lg:grid-cols-12">
                    {/* BEST SELLERS */}
                    <Panel title="Best sellers" description="Top items by orders" className="lg:col-span-7">
                        {analytics.popularProducts?.length > 0 ? (
                            <ol className="divide-y divide-[#c7ad78]/25">
                                {analytics.popularProducts.map((product, index) => (
                                    <li key={product.name} className="py-4 first:pt-0 last:pb-0">
                                        <div className="flex items-start gap-4">
                                            <span className="w-6 shrink-0 pt-0.5 text-right font-serif text-xl font-semibold text-[#c7ad78]">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="min-w-0">
                                                        <p className="truncate font-medium text-[#370a06]">{product.name}</p>
                                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                            <Badge
                                                                variant="outline"
                                                                className="border-[#c7ad78]/60 text-xs text-[#7a6350]"
                                                            >
                                                                {product.category}
                                                            </Badge>
                                                            {product.is_spicy && (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-[#9b552d]/50 text-xs text-[#9b552d]"
                                                                >
                                                                    🌶️ Spicy
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0 text-right">
                                                        <p className="font-semibold tabular-nums text-[#370a06]">
                                                            {product.orders} orders
                                                        </p>
                                                        <p className="text-sm tabular-nums text-[#7a6350]">
                                                            {peso(product.revenue)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#eadcc3]/60">
                                                    <div
                                                        className="h-full rounded-full bg-[#9b552d]"
                                                        style={{ width: `${Math.max(3, (product.revenue / topRevenue) * 100)}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <Empty>No product data yet</Empty>
                        )}
                    </Panel>

                    <div className="space-y-6 lg:col-span-5">
                        {/* ORDER STATUS */}
                        <Panel
                            title="Order status"
                            aside={
                                <p className="text-right text-sm text-[#7a6350]">
                                    <span className="block font-serif text-xl font-semibold leading-none text-[#370a06]">
                                        {statusTotal.toLocaleString()}
                                    </span>
                                    orders
                                </p>
                            }
                        >
                            {analytics.orderStatusData?.length > 0 ? (
                                <>
                                    <div
                                        className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
                                        role="img"
                                        aria-label="Share of orders by status"
                                    >
                                        {analytics.orderStatusData.map((s) => (
                                            <div
                                                key={s.status}
                                                title={`${s.status}: ${s.count}`}
                                                style={{
                                                    flexGrow: s.count,
                                                    flexBasis: 0,
                                                    backgroundColor: statusColors[s.status] ?? "#9ca3af",
                                                }}
                                            />
                                        ))}
                                    </div>
                                    <ul className="mt-5 space-y-2.5 text-sm">
                                        {analytics.orderStatusData.map((s) => (
                                            <li key={s.status} className="flex items-center gap-3">
                                                <span
                                                    className="h-3 w-3 shrink-0 rounded-sm"
                                                    style={{ backgroundColor: statusColors[s.status] ?? "#9ca3af" }}
                                                />
                                                <span className="flex-1 capitalize text-[#370a06]">{s.status}</span>
                                                <span className="tabular-nums text-[#7a6350]">{s.count}</span>
                                                <span className="w-12 text-right tabular-nums text-[#9b8068]">
                                                    {s.percentage}%
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            ) : (
                                <Empty>No order status data yet</Empty>
                            )}
                        </Panel>

                        {/* PAYMENT METHODS */}
                        <Panel title="Payment methods">
                            {analytics.paymentMethodData?.length > 0 ? (
                                <ul className="space-y-4">
                                    {analytics.paymentMethodData.map((p) => (
                                        <li key={p.method}>
                                            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                                                <span className="font-medium capitalize text-[#370a06]">{p.method}</span>
                                                <span className="tabular-nums text-[#7a6350]">
                                                    {p.count} orders · {p.percentage}%
                                                </span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-[#eadcc3]/60">
                                                <div
                                                    className="h-full rounded-full bg-[#54170f]"
                                                    style={{ width: `${Math.min(p.percentage, 100)}%` }}
                                                />
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <Empty>No payment data yet</Empty>
                            )}
                        </Panel>
                    </div>
                </div>

                {/* CATEGORY PERFORMANCE */}
                <Panel title="Revenue by category" description="Which parts of the menu earn the most">
                    {categories.length > 0 ? (
                        <ul className="grid gap-x-12 gap-y-5 md:grid-cols-2">
                            {categories.map((c) => (
                                <li key={c.category}>
                                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                                        <span className="truncate font-medium text-[#370a06]">{c.category}</span>
                                        <span className="shrink-0 tabular-nums text-[#7a6350]">
                                            {peso(c.revenue)}
                                            <span className="ml-2 text-[#9b8068]">
                                                {Math.round((c.revenue / categoryTotal) * 100)}%
                                            </span>
                                        </span>
                                    </div>
                                    <div className="h-2.5 overflow-hidden rounded-full bg-[#eadcc3]/60">
                                        <div
                                            className="h-full rounded-full bg-[#c7ad78]"
                                            style={{ width: `${Math.max(2, (c.revenue / topCategory) * 100)}%` }}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <Empty>No category data yet</Empty>
                    )}
                </Panel>
            </div>
        </div>
    )
}