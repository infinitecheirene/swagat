"use client"

import { useEffect, useState, type ReactNode } from "react"
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface AnalyticsData {
    keyMetrics: {
        totalRevenue: number
        totalOrders: number
        averageOrderValue: number
        totalCustomers: number
        growthRate: number
    }
    revenueData: Array<{ date: string; revenue: number; orders: number }>
    orderStatusData: Array<{ status: string; count: number; percentage: number }>
    paymentMethodData: Array<{ method: string; count: number; percentage: number }>
    popularProducts: Array<{
        name: string
        orders: number
        revenue: number
        category: string
        is_spicy: boolean
    }>
    categoryData: Array<{ category: string; orders: number; revenue: number }>
    productsCount: number
    error?: string
}

const statusColors: Record<string, string> = {
    delivered: "#54170f",
    preparing: "#c7ad78",
    confirmed: "#9b552d",
    ready: "#370a06",
    pending: "#d7c6a5",
    cancelled: "#9ca3af",
}

const axisProps = { stroke: "#9b8068", fontSize: 12, tickLine: false, axisLine: false } as const

const tooltipStyle = {
    backgroundColor: "#fffdf8",
    border: "1px solid rgba(199,173,120,0.5)",
    borderRadius: 8,
    fontSize: 12,
}

const peso = (n: number) => `₱${(n || 0).toLocaleString("en-PH")}`
const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n)

function Panel({
    title,
    description,
    children,
    className,
}: {
    title: string
    description?: string
    children: ReactNode
    className?: string
}) {
    return (
        <section className={cn("min-w-0 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5 sm:p-6", className)}>
            <header className="mb-5">
                <h2 className="font-serif text-lg font-semibold text-[#370a06]">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-[#7a6350]">{description}</p>}
            </header>
            {children}
        </section>
    )
}

function Empty({ children, height = 220 }: { children: ReactNode; height?: number }) {
    return (
        <div className="flex items-center justify-center text-sm text-[#9b8068]" style={{ height }}>
            {children}
        </div>
    )
}

function DashboardSkeleton() {
    return (
        <div className="mx-auto w-full max-w-7xl animate-pulse space-y-6" aria-busy="true" aria-label="Loading dashboard">
            <div className="h-8 w-48 rounded-md bg-[#c7ad78]/25" />
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-[#c7ad78]/30 xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-28 bg-[#fffdf8]" />
                ))}
            </div>
            <div className="h-80 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]" />
            <div className="grid gap-6 xl:grid-cols-2">
                <div className="h-72 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]" />
                <div className="h-72 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]" />
            </div>
        </div>
    )
}

export default function AdminDashboard() {
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const controller = new AbortController()

        const fetchAnalytics = async () => {
            try {
                const response = await fetch("/api/dashboard", { signal: controller.signal })
                if (!response.ok) throw new Error(`Request failed (${response.status})`)

                const data = await response.json()
                if (!data.success) throw new Error(data.message || "Failed to fetch analytics")

                setAnalytics(data.data)
            } catch (err) {
                if (controller.signal.aborted) return
                setError(err instanceof Error ? err.message : "Unknown error occurred")
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        fetchAnalytics()
        return () => controller.abort()
    }, [])

    if (loading) return <DashboardSkeleton />

    if (error || !analytics) {
        return (
            <div className="mx-auto flex w-full max-w-md flex-col items-center rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-8 text-center">
                <h2 className="font-serif text-xl font-semibold text-[#370a06]">Couldn’t load the dashboard</h2>
                <p className="mt-2 text-sm text-[#7a6350]">{error || "No data was returned."}</p>
                <p className="mt-1 text-sm text-[#7a6350]">Check that your API is running, then try again.</p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-5 inline-flex h-9 items-center rounded-lg bg-[#370a06] px-4 text-sm font-medium text-[#fffdf8] transition-colors hover:bg-[#54170f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] focus-visible:ring-offset-2"
                >
                    Try again
                </button>
            </div>
        )
    }

    const k = analytics.keyMetrics
    const hasOrders = !!k && k.totalOrders > 0

    if (!hasOrders) {
        return (
            <div className="mx-auto w-full max-w-3xl space-y-6">
                <Panel title="No orders yet" description="Analytics appear here once orders come in.">
                    <p className="text-sm text-[#7a6350]">
                        {analytics.error ||
                            "The orders endpoint returned nothing. Create an order, or check that the API request is authenticated."}
                    </p>
                    {analytics.productsCount > 0 && (
                        <p className="mt-4 rounded-lg border border-[#c7ad78]/40 bg-[#f7f2e8] px-4 py-3 text-sm text-[#370a06]">
                            {analytics.productsCount} products are in your menu and ready to order.
                        </p>
                    )}
                </Panel>
            </div>
        )
    }

    const growth = k.growthRate || 0

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6">
            <div>
                <h2 className="font-serif text-2xl font-semibold text-[#370a06] sm:text-3xl">Restaurant overview</h2>
                <p className="mt-1 text-sm text-[#7a6350]">Sales and orders for the last 30 days.</p>
            </div>

            {/* KEY METRICS — revenue is the one dark, emphasized cell */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#c7ad78]/30 xl:grid-cols-4">
                <div className="col-span-2 bg-[#370a06] p-5 text-[#f3e8d6] sm:p-6 xl:col-span-1">
                    <p className="text-sm text-[#e9dfd0]/70">Total revenue</p>
                    <p className="mt-2 font-serif text-3xl font-semibold text-[#f2d69b]">{peso(k.totalRevenue)}</p>
                    <p className="mt-1 text-xs text-[#e9dfd0]/70">
                        {growth >= 0 ? "+" : ""}
                        {growth}% vs last month
                    </p>
                </div>
                {[
                    { label: "Orders", value: (k.totalOrders || 0).toLocaleString(), note: "Last 30 days" },
                    { label: "Average order", value: peso(k.averageOrderValue), note: "Per order" },
                    { label: "Customers", value: (k.totalCustomers || 0).toLocaleString(), note: "Unique customers" },
                ].map((m) => (
                    <div key={m.label} className="bg-[#fffdf8] p-5 sm:p-6">
                        <p className="text-sm text-[#7a6350]">{m.label}</p>
                        <p className="mt-2 font-serif text-2xl font-semibold text-[#370a06]">{m.value}</p>
                        <p className="mt-1 text-xs text-[#9b8068]">{m.note}</p>
                    </div>
                ))}
            </div>

            {/* REVENUE TREND */}
            <Panel title="Revenue" description="Daily revenue for the last 30 days">
                {analytics.revenueData?.length > 0 ? (
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={analytics.revenueData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#c7ad78" stopOpacity={0.55} />
                                        <stop offset="100%" stopColor="#c7ad78" stopOpacity={0.03} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} stroke="#eadcc3" strokeDasharray="3 3" />
                                <XAxis dataKey="date" {...axisProps} minTickGap={24} />
                                <YAxis {...axisProps} width={48} tickFormatter={(v) => compact(v)} />
                                <Tooltip
                                    contentStyle={tooltipStyle}
                                    formatter={(v: number) => [peso(v), "Revenue"]}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#370a06"
                                    strokeWidth={2}
                                    fill="url(#revFill)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <Empty height={288}>No revenue data yet</Empty>
                )}
            </Panel>

            <div className="grid gap-6 xl:grid-cols-2">
                {/* ORDER STATUS */}
                <Panel title="Order status" description="Where current orders stand">
                    {analytics.orderStatusData?.length > 0 ? (
                        <div className="flex flex-col items-center gap-6 sm:flex-row">
                            <div className="h-44 w-44 shrink-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={analytics.orderStatusData}
                                            dataKey="count"
                                            nameKey="status"
                                            innerRadius={50}
                                            outerRadius={80}
                                            paddingAngle={2}
                                            stroke="none"
                                        >
                                            {analytics.orderStatusData.map((entry) => (
                                                <Cell key={entry.status} fill={statusColors[entry.status] ?? "#9ca3af"} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={tooltipStyle} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <ul className="w-full min-w-0 space-y-2.5 text-sm">
                                {analytics.orderStatusData.map((s) => (
                                    <li key={s.status} className="flex items-center gap-3">
                                        <span
                                            className="h-3 w-3 shrink-0 rounded-sm"
                                            style={{ backgroundColor: statusColors[s.status] ?? "#9ca3af" }}
                                        />
                                        <span className="flex-1 capitalize text-[#370a06]">{s.status}</span>
                                        <span className="tabular-nums text-[#7a6350]">{s.count}</span>
                                        <span className="w-12 text-right tabular-nums text-[#9b8068]">{s.percentage}%</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <Empty>No order status data yet</Empty>
                    )}
                </Panel>

                {/* PAYMENT METHODS */}
                <Panel title="Payment methods" description="How customers pay">
                    {analytics.paymentMethodData?.length > 0 ? (
                        <ul className="space-y-4">
                            {analytics.paymentMethodData.map((p) => (
                                <li key={p.method}>
                                    <div className="mb-1.5 flex items-baseline justify-between text-sm">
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

            <div className="grid gap-6 xl:grid-cols-5">
                {/* POPULAR PRODUCTS */}
                <Panel title="Best sellers" description="Top items by orders" className="xl:col-span-3">
                    {analytics.popularProducts?.length > 0 ? (
                        <ol className="divide-y divide-[#c7ad78]/25">
                            {analytics.popularProducts.map((product, index) => (
                                <li key={product.name} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#370a06] text-sm font-semibold text-[#f2d69b]">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium text-[#370a06]">{product.name}</p>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                            <Badge variant="outline" className="border-[#c7ad78]/60 text-xs text-[#7a6350]">
                                                {product.category}
                                            </Badge>
                                            {product.is_spicy && (
                                                <Badge variant="outline" className="border-[#9b552d]/50 text-xs text-[#9b552d]">
                                                    🌶️ Spicy
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="font-semibold tabular-nums text-[#370a06]">{product.orders} orders</p>
                                        <p className="text-sm tabular-nums text-[#7a6350]">{peso(product.revenue)}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <Empty>No product data yet</Empty>
                    )}
                </Panel>

                {/* CATEGORY PERFORMANCE */}
                <Panel title="Revenue by category" description="Which parts of the menu earn most" className="xl:col-span-2">
                    {analytics.categoryData?.length > 0 ? (
                        <div className="w-full" style={{ height: Math.max(220, analytics.categoryData.length * 44) }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={analytics.categoryData}
                                    layout="vertical"
                                    margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
                                >
                                    <CartesianGrid horizontal={false} stroke="#eadcc3" strokeDasharray="3 3" />
                                    <XAxis type="number" {...axisProps} tickFormatter={(v) => compact(v)} />
                                    <YAxis dataKey="category" type="category" {...axisProps} width={96} />
                                    <Tooltip
                                        contentStyle={tooltipStyle}
                                        cursor={{ fill: "rgba(199,173,120,0.12)" }}
                                        formatter={(v: number) => [peso(v), "Revenue"]}
                                    />
                                    <Bar dataKey="revenue" fill="#54170f" radius={[0, 4, 4, 0]} barSize={18} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <Empty>No category data yet</Empty>
                    )}
                </Panel>
            </div>
        </div>
    )
}