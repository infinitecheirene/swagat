"use client"

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  CheckCircle,
  ChefHat,
  Clock,
  LogIn,
  Package,
  Plus,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiClient, fetchApi } from "@/lib/api"
import type { Order, User as UserData } from "@/types"
import { toast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"
import TestimonialCta from "@/components/sections/testimonial-cta"

// Extra fields the orders API returns for each order. Everything is optional, so a missing
// field is simply not shown.
interface OrderDetailItem {
  id?: number
  name: string
  price: number | string
  quantity: number
  image_url?: string | null
  is_spicy?: boolean
  vegan_option?: boolean
}

interface OrderExtras {
  items?: OrderDetailItem[]
  subtotal?: number | string | null
  discount_amount?: number | string | null
  vat_amount?: number | string | null
  service_charge?: number | string | null
  delivery_fee?: number | string | null
  delivery_option?: "delivery" | "pickup"
  estimated_delivery_minutes?: number | null
  delivery_address?: string | null
  delivery_city?: string | null
  delivery_zip_code?: string | null
  payment_method?: string | null
  notes?: string | null
}

const statusStyles: Record<string, { label: string; icon: LucideIcon; className: string }> = {
  pending: { label: "Pending", icon: Clock, className: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
  confirmed: { label: "Confirmed", icon: ChefHat, className: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
  preparing: { label: "Preparing", icon: ChefHat, className: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
  ready: { label: "Ready", icon: Package, className: "border-violet-400/30 bg-violet-400/10 text-violet-200" },
  out_for_delivery: { label: "Out for delivery", icon: Truck, className: "border-violet-400/30 bg-violet-400/10 text-violet-200" },
  delivered: { label: "Delivered", icon: CheckCircle, className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" },
  completed: { label: "Completed", icon: CheckCircle, className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" },
  cancelled: { label: "Cancelled", icon: XCircle, className: "border-red-400/30 bg-red-400/10 text-red-200" },
}

// Statuses an order can be filtered by, in order
const filterStatuses = ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"]

// Statuses an order can still be cancelled in
const cancellableStatuses = ["pending", "confirmed"]

const paymentLabels: Record<string, string> = {
  card: "Card",
  qrph: "QRPh",
  bank_transfer: "Bank transfer",
  cash: "Cash on delivery",
  gcash: "GCash",
  paypal: "PayPal",
  bpi: "BPI Online",
  maya: "Maya",
}
const peso = (v: number | string | null | undefined) =>
  `₱${(Number(v) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// Cancelled orders are refunded 50% of the total
const REFUND_RATE = 0.5
const refundFor = (total: number | string | null | undefined) =>
  Math.round((Number(total) || 0) * REFUND_RATE * 100) / 100

const has = (v: unknown) => v !== undefined && v !== null && v !== ""

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })

const filterLabel = (value: string) => (value === "all" ? "All" : (statusStyles[value]?.label ?? value))

const pageBg = "min-h-screen bg-[#170503] px-4 pb-16 pt-28 text-white sm:pt-32"
const primaryBtn = "bg-[#ff9900] font-semibold text-[#14130F] hover:bg-[#F2B658]"
const dangerOutlineBtn = "border-red-400/40 bg-transparent text-red-300 hover:bg-red-500/10 hover:text-red-200"
const rowCls = "rounded-xl border border-white/10 bg-[#250604]/80 p-4 sm:p-5"


function StatusBadge({ status }: { status: string }) {
  const info = statusStyles[status] ?? statusStyles.pending
  const Icon = info.icon
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        info.className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {info.label ?? status}
    </span>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-white/50">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-white/90">{children}</dd>
    </div>
  )
}

function OrderDetails({ order }: { order: Order }) {
  const extras = order as unknown as OrderExtras
  const items = Array.isArray(extras.items) ? extras.items : []
  const isPickup = extras.delivery_option === "pickup"
  const address = [extras.delivery_address, extras.delivery_city, extras.delivery_zip_code].filter(Boolean).join(", ")

  const totals: { label: string; value: string }[] = []
  if (has(extras.subtotal)) totals.push({ label: "Subtotal", value: peso(extras.subtotal) })
  if (Number(extras.discount_amount) > 0) totals.push({ label: "Discount", value: `−${peso(extras.discount_amount)}` })
  if (has(extras.vat_amount)) totals.push({ label: "VAT (12%)", value: peso(extras.vat_amount) })
  if (has(extras.service_charge)) totals.push({ label: "Service charge (10%)", value: peso(extras.service_charge) })
  if (has(extras.delivery_fee) && (!isPickup || Number(extras.delivery_fee) > 0))
    totals.push({ label: "Delivery fee", value: peso(extras.delivery_fee) })

  return (
    <div className="space-y-5">
      {/* Dishes */}
      <div>
        <h4 className="font-display text-lg font-medium text-[#f1e9db]">Dishes</h4>
        {items.length === 0 ? (
          <p className="mt-2 text-sm text-white/60">Dish details aren’t available for this order.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/10">
            {items.map((item, index) => (
              <li key={`${item.id ?? index}-${index}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
                  <Image
                    src={item.image_url || "/placeholder-food.jpg"}
                    alt={item.name}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{item.name}</p>
                  <p className="text-xs text-white/55">
                    {item.quantity} × {peso(item.price)}
                    {item.is_spicy && " · Spicy"}
                    {item.vegan_option && " · Vegan"}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-white">
                  {peso((Number(item.price) || 0) * (Number(item.quantity) || 0))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Totals */}
      <dl className="space-y-1.5 rounded-lg bg-black/20 p-4 text-sm">
        {totals.map((row) => (
          <div key={row.label} className="flex justify-between text-white/65">
            <dt>{row.label}</dt>
            <dd className="tabular-nums">{row.value}</dd>
          </div>
        ))}
        <div
          className={cn(
            "flex justify-between font-semibold text-white",
            totals.length > 0 && "border-t border-white/10 pt-2",
          )}
        >
          <dt>Total</dt>
          <dd className="tabular-nums text-[#E8A33D]">{peso(order.total_amount)}</dd>
        </div>
      </dl>

      {/* Order info */}
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Detail label="Placed on">{longDate(order.created_at)}</Detail>
        {extras.delivery_option && <Detail label="Order type">{isPickup ? "Pick-up" : "Delivery"}</Detail>}
        {!isPickup && address && (
          <div className="sm:col-span-2">
            <Detail label="Delivery address">{address}</Detail>
          </div>
        )}
        {has(extras.estimated_delivery_minutes) && (
          <Detail label="Estimated time">{extras.estimated_delivery_minutes} minutes</Detail>
        )}
        {extras.payment_method && (
          <Detail label="Payment method">{paymentLabels[extras.payment_method] ?? extras.payment_method}</Detail>
        )}
        <Detail label="Payment reference">{order.payment_reference_number || "Not provided"}</Detail>
        <Detail label="Payment receipt">{order.has_receipt ? "Uploaded" : "Not uploaded"}</Detail>
        {extras.notes && (
          <div className="sm:col-span-2">
            <Detail label="Your notes">
              <span className="whitespace-pre-wrap">{extras.notes}</span>
            </Detail>
          </div>
        )}
      </dl>
    </div>
  )
}

function OrderRow({
  order,
  cancelling,
  onCancel,
  onView,
}: {
  order: Order
  cancelling: boolean
  onCancel: (o: Order) => void
  onView: (o: Order) => void
}) {
  const cancellable = cancellableStatuses.includes(order.order_status)
  const itemCount = order.items?.length || 0

  return (
    <li className={rowCls}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3
            className={cn(
              "break-all font-display text-xl font-medium text-[#f1e9db]",
              order.order_status === "cancelled" && "line-through decoration-white/30",
            )}
          >
            #{order.order_number}
          </h3>
          <p className="mt-0.5 text-sm text-white/60">
            Placed {shortDate(order.created_at)} · {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <StatusBadge status={order.order_status} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/60">
          Total <span className="ml-2 font-display text-2xl font-medium text-[#E8A33D]">{peso(order.total_amount)}</span>
        </p>
        <div className="flex items-center gap-2">
          {cancellable && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onCancel(order)}
              disabled={cancelling}
              className={dangerOutlineBtn}
            >
              {cancelling ? "Cancelling…" : "Cancel order"}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onView(order)}
            className="text-white/80 hover:bg-white/10 hover:text-white"
          >
            View details
          </Button>
        </div>
      </div>
    </li>
  )
}

function ListSkeleton() {
  return (
    <ul className="space-y-4" aria-busy="true" aria-label="Loading your orders">
      {[0, 1, 2].map((i) => (
        <li key={i} className={cn(rowCls, "space-y-3")}>
          <div className="h-6 w-1/2 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-white/[0.06]" />
        </li>
      ))}
    </ul>
  )
}

function Notice({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-white/15 px-6 py-14 text-center">
      <h2 className="font-display text-2xl font-medium text-[#f1e9db]">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/60">{body}</p>
      {children && <div className="mt-6 flex justify-center gap-3">{children}</div>}
    </div>
  )
}

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([])
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<Pick<UserData, "id" | "name"> | null>(null)
  const [activeFilter, setActiveFilter] = useState("all")
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null)
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null)
  const [orderToView, setOrderToView] = useState<Order | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      const token = localStorage.getItem("auth_token")
      if (!token) return

      const stored = localStorage.getItem("user_data")
      if (stored) {
        try {
          setUser(JSON.parse(stored) as Pick<UserData, "id" | "name">)
        } catch (error) {
          console.error("Error parsing user data:", error instanceof Error ? error.name : "Unknown error")
        }
      }

      const response = await apiClient.getOrders()
      if (response.success && response.data) {
        const data = response.data
        const list = Array.isArray(data) ? data : (data.data ?? data.orders)
        if (Array.isArray(list)) setOrders(list)
        else setFailed(true)
      } else {
        setFailed(true)
      }
    } catch (error) {
      console.error("Error loading orders:", error instanceof Error ? error.name : "Unknown error")
      setFailed(true)
      toast({
        title: "Couldn’t load your orders",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleCancelOrder = async () => {
    if (!orderToCancel) return
    const target = orderToCancel
    setCancellingOrderId(target.id)
    setOrderToCancel(null)

    try {
      const token = localStorage.getItem("auth_token")
      const data = await fetchApi<{
        success?: boolean
        message?: string
        refund_amount?: number | string
      }>(`${process.env.NEXT_PUBLIC_API_URL}/api/orders/${target.id}/cancel`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      })
      if (!data.success) throw new Error(data.message || "The order could not be cancelled.")

      // Prefer the amount the server actually refunded; fall back to 50%
      const refunded = has(data.refund_amount) ? Number(data.refund_amount) : refundFor(target.total_amount)

      setOrders((list) => list.map((o) => (o.id === target.id ? { ...o, order_status: "cancelled" as const } : o)))
      toast({
        title: "Order cancelled",
        description: `Order #${target.order_number} was cancelled. ${peso(refunded)} will be refunded.`,
      })
    } catch (error: unknown) {
      toast({
        title: "Couldn’t cancel order",
        description: getUserFriendlyErrorMessage(error, "Unable to cancel the order. Please try again."),
        variant: "destructive",
      })
    } finally {
      setCancellingOrderId(null)
    }
  }

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: orders.length }
    for (const order of orders) result[order.order_status] = (result[order.order_status] ?? 0) + 1
    return result
  }, [orders])

  // Only offer statuses that have orders in them (plus whichever filter is active)
  const filterOptions = ["all", ...filterStatuses.filter((s) => (counts[s] ?? 0) > 0 || s === activeFilter)]

  // Newest first
  const visibleOrders = useMemo(
    () =>
      orders
        .filter((o) => activeFilter === "all" || o.order_status === activeFilter)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [orders, activeFilter],
  )

  if (loading) {
    return (
      <div className={pageBg}>
        <div className="mx-auto w-full max-w-4xl">
          <ListSkeleton />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className={cn(pageBg, "flex items-center justify-center")}>
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#1D1B14] p-8 text-center sm:p-10">
          <h1 className="font-display text-3xl font-medium text-[#f1e9db]">Sign in to see your orders</h1>
          <p className="mt-3 text-sm leading-6 text-white/60">Your past and current orders will appear here.</p>
          <div className="mt-8 flex flex-col gap-3">
            <Button asChild className={cn("h-11", primaryBtn)}>
              <Link href="/login">
                <LogIn className="mr-2 h-4 w-4" />
                Sign in
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 border-white/20 bg-transparent text-white/80 hover:border-[#E8A33D]/50 hover:bg-white/5 hover:text-[#E8A33D]"
            >
              <Link href="/register">Create account</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={pageBg}>
      {/* Cancel confirmation */}
      <AlertDialog open={!!orderToCancel} onOpenChange={(open) => !open && setOrderToCancel(null)}>
        <AlertDialogContent className="max-w-md border-white/10 bg-[#1D1B14] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl font-medium text-[#f1e9db]">
              Cancel this order?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm leading-6 text-white/65">
                <p>
                  Order <span className="font-semibold text-white">#{orderToCancel?.order_number}</span> will be
                  cancelled. This can’t be undone.
                </p>
                <dl className="space-y-1.5 rounded-lg bg-black/20 p-3">
                  <div className="flex justify-between">
                    <dt>Order total</dt>
                    <dd className="tabular-nums">{peso(orderToCancel?.total_amount)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-1.5 font-semibold text-white">
                    <dt>Refund (50%)</dt>
                    <dd className="tabular-nums text-[#E8A33D]">{peso(refundFor(orderToCancel?.total_amount))}</dd>
                  </div>
                </dl>
                <p className="text-xs text-white/50">The remaining 50% is non-refundable.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0 border-white/20 bg-transparent text-white/75 hover:bg-white/5 hover:text-white">
              Keep order
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelOrder} className="bg-red-500 font-semibold text-white hover:bg-red-600">
              Cancel order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Order details modal */}
      <Dialog open={!!orderToView} onOpenChange={(open) => !open && setOrderToView(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-white/10 bg-[#1D1B14] text-white">
          {orderToView && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
                  <DialogTitle className="break-all font-display text-2xl font-medium text-[#f1e9db]">
                    #{orderToView.order_number}
                  </DialogTitle>
                  <StatusBadge status={orderToView.order_status} />
                </div>
                <DialogDescription className="text-white/60">
                  Placed {shortDate(orderToView.created_at)}
                </DialogDescription>
              </DialogHeader>

              <OrderDetails order={orderToView} />

              {cancellableStatuses.includes(orderToView.order_status) && (
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      const target = orderToView
                      setOrderToView(null)
                      setOrderToCancel(target)
                    }}
                    className={dangerOutlineBtn}
                  >
                    Cancel order
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <div className="mx-auto w-full max-w-4xl">
        <header className="flex flex-col gap-5 border-b border-[#c7ad78]/20 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-display text-4xl font-medium text-[#f1e9db]">Your orders</h1>
          <Button asChild className={cn("h-11 self-start px-5 sm:self-auto", primaryBtn)}>
            <Link href="/menu">
              <Plus className="mr-2 h-4 w-4" />
              Browse menu
            </Link>
          </Button>
        </header>

        {/* Status filter */}
        {orders.length > 0 && (
          <div className="-mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div role="group" aria-label="Filter by status" className="flex w-max gap-2">
              {filterOptions.map((value) => {
                const active = activeFilter === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(value)}
                    className={cn(
                      "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]",
                      active
                        ? "border-[#E8A33D] bg-[#E8A33D] font-semibold text-[#14130F]"
                        : "border-white/15 text-white/70 hover:bg-white/5",
                    )}
                  >
                    {filterLabel(value)}
                    <span className={cn("text-xs tabular-nums", active ? "text-[#14130F]/70" : "text-white/40")}>
                      {counts[value] ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Content */}
        <div className="mt-6">
          {failed && orders.length === 0 ? (
            <Notice title="We couldn’t load your orders" body="Check your connection and try again.">
              <Button onClick={() => void load()} className={primaryBtn}>
                Try again
              </Button>
            </Notice>
          ) : orders.length === 0 ? (
            <Notice title="No orders yet" body="Order from the menu and your orders will show up here.">
              <Button asChild className={primaryBtn}>
                <Link href="/menu">Browse menu</Link>
              </Button>
            </Notice>
          ) : visibleOrders.length === 0 ? (
            <Notice
              title={`No ${filterLabel(activeFilter).toLowerCase()} orders`}
              body="Nothing matches this filter. Show all to see everything."
            >
              <Button
                variant="outline"
                onClick={() => setActiveFilter("all")}
                className="border-white/20 bg-transparent text-white/80 hover:bg-white/5 hover:text-white"
              >
                Show all
              </Button>
            </Notice>
          ) : (
            <ul className="space-y-4">
              {visibleOrders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  cancelling={cancellingOrderId === order.id}
                  onCancel={setOrderToCancel}
                  onView={setOrderToView}
                />
              ))}
            </ul>
          )}
        </div>

        <TestimonialCta />
      </div>
    </div>
  )
}

export default Orders