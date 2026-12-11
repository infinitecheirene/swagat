"use client"

import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Edit,
  Loader2,
  MapPin,
  Package,
  Phone,
  Mail,
  Search,
  Trash2,
  Truck,
  User,
  X,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useToast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { ErrorState } from "@/components/ui/error-state"
import { cn } from "@/lib/utils"

/* ============================== types & config ============================== */

interface OrderItem {
  id: number
  name: string
  description: string | null
  price: number
  original_price?: number
  quantity: number
  category: string | null
  is_spicy: boolean
  vegan_option: boolean
  image_url: string | null
}

type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled"

interface Order {
  id: number
  order_number: string
  customer_name: string
  customer_email: string
  customer_phone: string
  delivery_address: string | null
  delivery_city: string | null
  delivery_zip_code: string | null
  payment_method: string
  payment_reference_number?: string | null
  payment_status?: string
  has_receipt?: boolean
  delivery_option?: "delivery" | "pickup"
  estimated_delivery_minutes?: number
  status: OrderStatus
  subtotal: number
  discount_amount: number
  vat_amount: number
  service_charge: number
  delivery_fee: number
  total_amount: number
  notes?: string
  receipt_file?: string
  items: OrderItem[]
  created_at: string
  updated_at: string
}

const orderStatuses: { value: OrderStatus; label: string; className: string; icon: typeof Clock }[] = [
  { value: "pending", label: "Pending", className: "bg-amber-500/15 text-amber-800", icon: Clock },
  { value: "confirmed", label: "Confirmed", className: "bg-blue-600/10 text-blue-800", icon: CheckCircle },
  { value: "preparing", label: "Preparing", className: "bg-orange-500/15 text-orange-800", icon: Package },
  { value: "ready", label: "Ready", className: "bg-emerald-600/10 text-emerald-800", icon: CheckCircle },
  { value: "delivered", label: "Delivered", className: "bg-green-700/15 text-green-900", icon: Truck },
  { value: "cancelled", label: "Cancelled", className: "bg-red-600/10 text-red-800", icon: XCircle },
]

const paymentMethods = [
  { value: "card", label: "Card" },
  { value: "qrph", label: "QRPh" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "cash", label: "Cash on Delivery" },
  { value: "gcash", label: "GCash" },
  { value: "paypal", label: "PayPal" },
  { value: "bpi", label: "BPI Online" },
  { value: "maya", label: "Maya" },
]

type SortKey = "created_at" | "order_number" | "customer_name" | "status" | "total_amount"
type SortDir = "asc" | "desc"

const sortOptions = [
  { value: "created_at:desc", label: "Newest first" },
  { value: "created_at:asc", label: "Oldest first" },
  { value: "total_amount:desc", label: "Total high to low" },
  { value: "total_amount:asc", label: "Total low to high" },
  { value: "customer_name:asc", label: "Customer A–Z" },
  { value: "status:asc", label: "Status A–Z" },
]

const pageSizeOptions = [
  { value: "10", label: "10" },
  { value: "25", label: "25" },
  { value: "50", label: "50" },
]

/* same palette as the products admin page */
const outlineBtn = "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
const primaryBtn = "bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
const inputCls =
  "border-[#c7ad78]/50 bg-[#fffdf8] text-[#370a06] placeholder:text-[#9b8068] focus-visible:ring-[#9b552d]"
const popoverCls = "border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] shadow-xl"
const itemCls = "focus:bg-[#c7ad78]/20 focus:text-[#370a06]"

/* ============================== helpers ============================== */

const toNumber = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? Number.parseFloat(v) : (v ?? 0)
  return Number.isFinite(n) ? n : 0
}
const peso = (v: number | string | null | undefined) =>
  `₱${toNumber(v).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const formatDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  })

const statusInfo = (s: string) => orderStatuses.find((x) => x.value === s)
const paymentLabel = (m: string) => paymentMethods.find((x) => x.value === m)?.label ?? m

/* ============================== small components ============================== */

function AppSelect({
  value,
  onValueChange,
  options,
  placeholder,
  className,
  label,
  id,
  disabled,
}: {
  value: string
  onValueChange: (v: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  className?: string
  label?: string
  id?: string
  disabled?: boolean
}) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} className={cn(inputCls, className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={popoverCls}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className={itemCls}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function StatusBadge({ status }: { status: string }) {
  const info = statusInfo(status)
  if (!info) return <Badge variant="outline">{status}</Badge>
  const Icon = info.icon
  return (
    <Badge variant="secondary" className={cn("gap-1 whitespace-nowrap px-2 text-xs font-medium", info.className)}>
      <Icon className="h-3 w-3" />
      {info.label}
    </Badge>
  )
}

function Kpi({ label, value, note, dark = false }: { label: string; value: string; note: string; dark?: boolean }) {
  return (
    <div className={cn("p-5 sm:p-6", dark ? "bg-[#370a06] text-[#f3e8d6]" : "bg-[#fffdf8]")}>
      <p className={cn("text-sm", dark ? "text-[#e9dfd0]/70" : "text-[#7a6350]")}>{label}</p>
      <p className={cn("mt-2 font-serif text-2xl font-semibold sm:text-3xl", dark ? "text-[#f2d69b]" : "text-[#370a06]")}>
        {value}
      </p>
      <p className={cn("mt-1 text-xs", dark ? "text-[#e9dfd0]/70" : "text-[#9b8068]")}>{note}</p>
    </div>
  )
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string
  sortKey: SortKey
  sort: { key: SortKey; dir: SortDir }
  onSort: (k: SortKey) => void
  className?: string
}) {
  const active = sort.key === sortKey
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("px-4 py-3 text-left", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1.5 font-medium text-[#370a06] hover:text-[#9b552d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
      >
        {label}
        <Icon className={cn("h-3.5 w-3.5", !active && "opacity-40")} />
      </button>
    </th>
  )
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof User; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#370a06]">
        <Icon className="h-4 w-4 text-[#9b552d]" />
        {title}
      </h3>
      {children}
    </section>
  )
}

function OrderActions({
  order,
  busy,
  onEdit,
  onDelete,
}: {
  order: Order
  busy: boolean
  onEdit: (order: Order) => void
  onDelete: (order: Order) => void
}) {
  return (
    <div className="flex items-center justify-end gap-2 whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
      <Button
        type="button"
        size="sm"
        disabled={busy}
        onClick={() => onEdit(order)}
        className="h-8 w-8 text-[#370a06] hover:bg-[#c7ad78]/20"
      >
        <Edit className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={busy}
        onClick={() => onDelete(order)}
        className="h-8 w-8 text-red-700 hover:bg-red-50 hover:text-red-700"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
      {busy && <Loader2 className="h-4 w-4 animate-spin text-[#9b552d]" aria-label="Updating order" />}
    </div>
  )
}

function OrderCard({
  order,
  busy,
  onView,
  onEdit,
  onDelete,
}: {
  order: Order
  busy: boolean
  onView: (o: Order) => void
  onEdit: (o: Order) => void
  onDelete: (o: Order) => void
}) {
  return (
    <article
      onClick={() => onView(order)}
      className="min-w-0 cursor-pointer rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4 transition-colors hover:border-[#c7ad78] hover:bg-[#f7f2e8]/50"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-[#370a06]">#{order.order_number}</p>
          <p className="truncate text-sm text-[#7a6350]">{order.customer_name}</p>
        </div>
        <OrderActions order={order} busy={busy} onEdit={onEdit} onDelete={onDelete} />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={order.status} />
        <span className="font-semibold tabular-nums text-[#370a06]">{peso(order.total_amount)}</span>
      </div>

      <p className="mt-2 text-xs text-[#9b8068]">
        {formatDate(order.created_at)} · {paymentLabel(order.payment_method)} ·{" "}
        {order.delivery_option === "pickup" ? "Pick-up" : "Delivery"}
      </p>
    </article>
  )
}

function PageSkeleton() {
  const bone = "animate-pulse rounded bg-[#c7ad78]/25"
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6" aria-busy="true" aria-label="Loading orders">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#c7ad78]/30 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-[#fffdf8] p-5">
            <div className={cn(bone, "h-4 w-1/2")} />
            <div className={cn(bone, "mt-3 h-7 w-2/3")} />
          </div>
        ))}
      </div>
      <div className={cn(bone, "h-24 w-full")} />
      <div className="overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
        <div className="h-11 bg-[#f7f2e8]" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-t border-[#c7ad78]/25 px-4 py-4">
            <div className={cn(bone, "h-4 w-24")} />
            <div className={cn(bone, "h-4 w-40")} />
            <div className={cn(bone, "ml-auto h-4 w-20")} />
            <div className={cn(bone, "h-4 w-16")} />
          </div>
        ))}
      </div>
    </div>
  )
}

/* ============================== page ============================== */

export default function OrdersAdminPage() {
  const { toast } = useToast()
  const router = useRouter()
  const hasLoadedRef = useRef(false)

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [viewing, setViewing] = useState<Order | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [toDelete, setToDelete] = useState<Order | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [receiptLoadingId, setReceiptLoadingId] = useState<number | null>(null)
  const [receiptLink, setReceiptLink] = useState<{ orderId: number; url: string } | null>(null)
  const receiptUrlRef = useRef<string | null>(null)

  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [payment, setPayment] = useState("all")
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "created_at", dir: "desc" })
  const [pageSize, setPageSize] = useState("10")
  const [page, setPage] = useState(1)

  useEffect(() => () => {
    if (receiptUrlRef.current) URL.revokeObjectURL(receiptUrlRef.current)
  }, [])

  /* ---------- data ---------- */

  const fetchOrders = useCallback(async () => {
    const initial = !hasLoadedRef.current
    if (initial) setLoading(true)
    setLoadError(null)

    try {
      const token = localStorage.getItem("auth_token")
      if (!token) {
        if (initial) setLoadError("Please sign in to access orders.")
        router.push("/login")
        return
      }

      const params = new URLSearchParams({ per_page: "100" })
      if (search.trim()) params.append("search", search.trim())

      const controller = new AbortController()
      const timeoutId = window.setTimeout(() => controller.abort(), 15000)
      let response: Response
      try {
        response = await fetch(`/api/orders?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "X-Admin-Request": "true",
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        })
      } finally {
        window.clearTimeout(timeoutId)
      }

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("auth_token")
          router.push("/login")
          return
        }
        throw new Error(`Request failed (${response.status})`)
      }

      const result = await response.json()
      if (!result.success) throw new Error(result.message || "Failed to fetch orders")
      if (!Array.isArray(result.data ?? [])) throw new Error("The orders response was invalid.")

      setOrders(
        (result.data ?? []).map((o: Order) => ({
          ...o,
          total_amount: Number(o.total_amount) || 0,
          subtotal: Number(o.subtotal) || 0,
          discount_amount: Number(o.discount_amount) || 0,
          vat_amount: Number(o.vat_amount) || 0,
          service_charge: Number(o.service_charge) || 0,
          delivery_fee: Number(o.delivery_fee) || 0,
          items: Array.isArray(o.items) ? o.items : [],
        })),
      )
      hasLoadedRef.current = true
    } catch (error: unknown) {
      const message = getUserFriendlyErrorMessage(error, "Unable to load orders.")
      if (initial) setLoadError(message)
      else toast({ variant: "destructive", title: "Refresh failed", description: message })
    } finally {
      if (initial) setLoading(false)
    }
  }, [router, search, toast])

  // debounce typing in the search box
  useEffect(() => {
    const id = setTimeout(() => void fetchOrders(), hasLoadedRef.current && search ? 400 : 0)
    return () => clearTimeout(id)
  }, [fetchOrders, search])

  const updateStatus = async (order: Order, next: OrderStatus) => {
    setUpdatingId(order.id)
    try {
      const token = localStorage.getItem("auth_token")
      if (!token) throw new Error("Authentication token not found")

      const response = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-Admin-Request": "true",
        },
        body: JSON.stringify({ status: next }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || "Failed to update order status.")

      // update locally so the open details panel reflects it immediately
      setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status: next } : o)))
      setViewing((v) => (v && v.id === order.id ? { ...v, status: next } : v))
      toast({ title: "Status updated", description: `Order #${order.order_number} is now ${statusInfo(next)?.label.toLowerCase()}.` })
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: "Couldn’t update status",
        description: getUserFriendlyErrorMessage(error, "There was an error updating the order status."),
      })
    } finally {
      setUpdatingId(null)
    }
  }

  const deleteOrder = async () => {
    if (!toDelete) return
    const order = toDelete
    setDeletingId(order.id)

    try {
      const token = localStorage.getItem("auth_token")
      if (!token) throw new Error("Authentication token not found")

      const response = await fetch(`/api/orders/${order.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Admin-Request": "true",
        },
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || "Failed to delete order.")

      setOrders((list) => list.filter((item) => item.id !== order.id))
      setViewing((current) => current?.id === order.id ? null : current)
      setToDelete(null)
      toast({ title: "Order deleted", description: `Order #${order.order_number} was permanently deleted.` })
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: "Couldn’t delete order",
        description: getUserFriendlyErrorMessage(error, "There was an error deleting the order."),
      })
    } finally {
      setDeletingId(null)
    }
  }

  const loadPaymentReceipt = async (orderId: number) => {
    setReceiptLoadingId(orderId)
    try {
      const token = localStorage.getItem("auth_token")
      if (!token) throw new Error("Please sign in again to view payment receipts.")

      const response = await fetch(`/api/orders/${orderId}/receipt`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.message || "Unable to load payment receipt.")
      }

      const url = URL.createObjectURL(await response.blob())
      if (receiptUrlRef.current) URL.revokeObjectURL(receiptUrlRef.current)
      receiptUrlRef.current = url
      setReceiptLink({ orderId, url })
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: "Receipt unavailable",
        description: getUserFriendlyErrorMessage(error, "Unable to load payment receipt."),
      })
    } finally {
      setReceiptLoadingId(null)
    }
  }

  const editOrder = (order: Order) => router.push(`/admin/order/${encodeURIComponent(order.order_number)}/edit`)

  const kpis = useMemo(() => {
    const active = orders.filter((o) => o.status !== "cancelled")
    const revenue = active.reduce((n, o) => n + toNumber(o.total_amount), 0)
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      revenue,
      average: active.length ? revenue / active.length : 0,
    }
  }, [orders])

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length }
    for (const o of orders) counts[o.status] = (counts[o.status] ?? 0) + 1
    return counts
  }, [orders])

  const filtered = useMemo(() => {
    const list = orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false
      if (payment !== "all" && o.payment_method !== payment) return false
      return true
    })
    const dir = sort.dir === "asc" ? 1 : -1
    return [...list].sort((a, b) => {
      switch (sort.key) {
        case "total_amount":
          return (a.total_amount - b.total_amount) * dir
        case "created_at":
          return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir
        default:
          return String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? "")) * dir
      }
    })
  }, [orders, status, payment, sort])

  const size = parseInt(pageSize, 10)
  const totalPages = Math.max(1, Math.ceil(filtered.length / size))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * size
  const pageRows = filtered.slice(startIndex, startIndex + size)
  const activeFilters = (status !== "all" ? 1 : 0) + (payment !== "all" ? 1 : 0) + (search.trim() ? 1 : 0)

  useEffect(() => setPage(1), [status, payment, search, sort, pageSize])

  const clearFilters = () => {
    setSearch("")
    setStatus("all")
    setPayment("all")
  }
  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }))

  /* ---------- render ---------- */

  if (loading) return <PageSkeleton />

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <ErrorState title="Couldn’t load orders" description={loadError} onRetry={fetchOrders} />
      </div>
    )
  }

  const viewingBusy = viewing ? updatingId === viewing.id : false

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#c7ad78]/30 xl:grid-cols-4">
        <Kpi dark label="Total orders" value={kpis.total.toLocaleString()} note="From all customers" />
        <Kpi label="Pending" value={kpis.pending.toLocaleString()} note="Waiting to be confirmed" />
        <Kpi label="Revenue" value={peso(kpis.revenue)} note="Excludes cancelled orders" />
        <Kpi label="Average order" value={peso(kpis.average)} note="Excludes cancelled orders" />
      </div>

      {/* TOOLBAR */}
      <section className="space-y-4 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b8068]" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number, customer or email"
            aria-label="Search orders"
            className={cn("pl-9", inputCls)}
          />
        </div>

        {/* Status tabs with counts */}
        <div className="-mx-1 overflow-x-auto px-1">
          <div role="tablist" aria-label="Filter by status" className="flex w-max gap-2">
            {[{ value: "all", label: "All" }, ...orderStatuses].map((s) => {
              const active = status === s.value
              return (
                <button
                  key={s.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatus(s.value)}
                  className={cn(
                    "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]",
                    active
                      ? "border-[#370a06] bg-[#370a06] text-[#fffdf8]"
                      : "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15",
                  )}
                >
                  {s.label}
                  <span className={cn("text-xs tabular-nums", active ? "text-[#f2d69b]" : "text-[#9b8068]")}>
                    {statusCounts[s.value] ?? 0}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
          <AppSelect
            label="Filter by payment method"
            value={payment}
            onValueChange={setPayment}
            options={[{ value: "all", label: "All payments" }, ...paymentMethods]}
            className="sm:w-48"
          />
          <div className="lg:hidden">
            <AppSelect
              label="Sort orders"
              value={`${sort.key}:${sort.dir}`}
              onValueChange={(v) => {
                const [key, dir] = v.split(":")
                setSort({ key: key as SortKey, dir: dir as SortDir })
              }}
              options={sortOptions}
              className="sm:w-48"
            />
          </div>
          {activeFilters > 0 && (
            <Button variant="ghost" onClick={clearFilters} className="col-span-2 justify-self-start text-[#9b552d] hover:bg-[#c7ad78]/15 sm:col-span-1">
              <X className="mr-1.5 h-4 w-4" />
              Clear filters
            </Button>
          )}
        </div>
      </section>

      {/* RESULTS */}
      {filtered.length === 0 ? (
        <section className="flex flex-col items-center rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-14 text-center">
          <Package className="mb-3 h-8 w-8 text-[#c7ad78]" />
          <p className="font-serif text-lg font-semibold text-[#370a06]">
            {orders.length === 0 ? "No orders yet" : "No orders match your filters"}
          </p>
          <p className="mt-1 text-sm text-[#7a6350]">
            {orders.length === 0 ? "New customer orders will show up here." : "Try a different search or clear the filters."}
          </p>
          {activeFilters > 0 && (
            <Button variant="outline" onClick={clearFilters} className={cn("mt-4", outlineBtn)}>
              Clear filters
            </Button>
          )}
        </section>
      ) : (
        <>
          {/* Mobile & tablet: cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {pageRows.map((o) => (
              <OrderCard key={o.id} order={o} busy={updatingId === o.id || deletingId === o.id} onView={setViewing} onEdit={editOrder} onDelete={setToDelete} />
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-[#c7ad78]/30 bg-[#f7f2e8]">
                <tr>
                  <SortHeader label="Order" sortKey="order_number" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Customer" sortKey="customer_name" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Status" sortKey="status" sort={sort} onSort={toggleSort} />
                  <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">Payment</th>
                  <SortHeader label="Total" sortKey="total_amount" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Placed" sortKey="created_at" sort={sort} onSort={toggleSort} className="hidden xl:table-cell" />
                  <th scope="col" className="w-36 px-4 py-3 text-right font-medium text-[#370a06]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c7ad78]/25">
                {pageRows.map((o) => (
                  <tr key={o.id} onClick={() => setViewing(o)} className="cursor-pointer transition-colors hover:bg-[#f7f2e8]/70">
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setViewing(o)
                        }}
                        className="font-semibold text-[#370a06] hover:text-[#9b552d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
                      >
                        #{o.order_number}
                      </button>
                      <p className="text-xs text-[#9b8068]">{o.delivery_option === "pickup" ? "Pick-up" : "Delivery"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[14rem] truncate font-medium text-[#370a06]">{o.customer_name}</p>
                      <p className="max-w-[14rem] truncate text-xs text-[#7a6350]">{o.customer_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="border-[#c7ad78]/60 font-normal text-[#7a6350]">
                        {paymentLabel(o.payment_method)}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-[#370a06]">{peso(o.total_amount)}</td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-[#7a6350] xl:table-cell">{formatDate(o.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <OrderActions order={o} busy={updatingId === o.id || deletingId === o.id} onEdit={editOrder} onDelete={setToDelete} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-[#7a6350]">
              <span>
                Showing {startIndex + 1}–{Math.min(startIndex + size, filtered.length)} of {filtered.length}
              </span>
              <span className="flex items-center gap-2">
                <label htmlFor="page-size">Per page</label>
                <AppSelect id="page-size" value={pageSize} onValueChange={setPageSize} options={pageSizeOptions} className="h-8 w-[76px]" />
              </span>
            </div>

            {totalPages > 1 && (
              <nav aria-label="Pagination" className="flex items-center gap-1.5">
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page">
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="min-w-24 px-2 text-center text-sm tabular-nums text-[#370a06]">
                  Page {currentPage} of {totalPages}
                </span>
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(totalPages)} disabled={currentPage === totalPages} aria-label="Last page">
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </nav>
            )}
          </div>
        </>
      )}

      {/* ORDER DETAILS (single panel, controlled) */}
      <Sheet open={!!viewing} onOpenChange={(open) => !open && setViewing(null)}>
        <SheetContent className="flex w-full flex-col gap-0 border-[#c7ad78]/40 bg-[#fbf5ea] p-0 text-[#370a06] sm:max-w-xl">
          {viewing && (
            <>
              <SheetHeader className="shrink-0 border-b border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-4 pr-14 text-left">
                <SheetTitle className="font-serif text-xl text-[#370a06]">Order #{viewing.order_number}</SheetTitle>
                <SheetDescription className="text-[#7a6350]">Placed {formatDate(viewing.created_at, true)}</SheetDescription>
              </SheetHeader>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
                {/* Status control */}
                <section className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4">
                  <label htmlFor="order-status" className="text-xs font-medium text-[#7a6350]">
                    Order status
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <AppSelect
                      id="order-status"
                      label="Order status"
                      value={viewing.status}
                      onValueChange={(v) => void updateStatus(viewing, v as OrderStatus)}
                      options={orderStatuses.map((s) => ({ value: s.value, label: s.label }))}
                      disabled={viewingBusy}
                      className="flex-1"
                    />
                    {viewingBusy && <Loader2 className="h-4 w-4 animate-spin text-[#9b552d]" />}
                  </div>
                  <p className="mt-3 text-xs text-[#7a6350]">
                    Paid with <span className="font-medium text-[#370a06]">{paymentLabel(viewing.payment_method)}</span>
                    {viewing.payment_status && ` · ${viewing.payment_status}`}
                  </p>
                  <p className="mt-2 text-sm text-[#7a6350]">
                    Reference number: <span className="font-medium text-[#370a06]">{viewing.payment_reference_number || "Not provided"}</span>
                  </p>
                  {viewing.has_receipt && (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={receiptLoadingId === viewing.id}
                        onClick={() => void loadPaymentReceipt(viewing.id)}
                        className={outlineBtn}
                      >
                        {receiptLoadingId === viewing.id ? "Loading receipt…" : "Load payment receipt"}
                      </Button>
                      {receiptLink?.orderId === viewing.id && (
                        <a
                          href={receiptLink.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-[#9b552d] underline"
                        >
                          Open receipt
                        </a>
                      )}
                    </div>
                  )}
                </section>

                {/* Customer */}
                <Section title="Customer" icon={User}>
                  <p className="font-medium">{viewing.customer_name}</p>
                  <div className="mt-2 space-y-1.5 text-sm text-[#7a6350]">
                    <p className="flex items-center gap-2 break-all">
                      <Mail className="h-4 w-4 shrink-0" />
                      {viewing.customer_email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0" />
                      {viewing.customer_phone}
                    </p>
                  </div>
                </Section>

                {/* Delivery */}
                <Section title={viewing.delivery_option === "pickup" ? "Pick-up" : "Delivery"} icon={MapPin}>
                  {viewing.delivery_option === "pickup" ? (
                    <p className="text-sm">Restaurant pick-up</p>
                  ) : (
                    <p className="text-sm">
                      {viewing.delivery_address}
                      <br />
                      {[viewing.delivery_city, viewing.delivery_zip_code].filter(Boolean).join(", ")}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-[#7a6350]">
                    Estimate: {viewing.estimated_delivery_minutes || 45} minutes
                  </p>
                </Section>

                {/* Items */}
                <Section title={`Items (${viewing.items.length})`} icon={Package}>
                  <ul className="divide-y divide-[#c7ad78]/25">
                    {viewing.items.map((item, i) => (
                      <li key={item.id ?? i} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#c7ad78]/30 bg-[#f7f2e8]">
                          <Image src={item.image_url || "/placeholder-food.jpg"} alt={item.name} fill sizes="48px" className="object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-[#7a6350]">
                            {item.quantity} × {peso(item.price)}
                            {item.is_spicy && " · Spicy"}
                            {item.vegan_option && " · Vegetarian"}
                          </p>
                        </div>
                        <p className="text-sm font-semibold tabular-nums">{peso(item.price * item.quantity)}</p>
                      </li>
                    ))}
                  </ul>
                </Section>

                {/* Totals */}
                <section className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4 text-sm">
                  <dl className="space-y-2">
                    {[
                      ["Subtotal", viewing.subtotal],
                      ...(viewing.discount_amount > 0 ? [["Discount", -viewing.discount_amount]] : []),
                      ["VAT", viewing.vat_amount],
                      ["Service charge", viewing.service_charge],
                      ["Delivery fee", viewing.delivery_fee],
                    ].map(([label, value]) => (
                      <div key={label as string} className="flex justify-between text-[#7a6350]">
                        <dt>{label}</dt>
                        <dd className="tabular-nums">{peso(value as number)}</dd>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-[#c7ad78]/30 pt-3 text-base font-semibold text-[#370a06]">
                      <dt>Total</dt>
                      <dd className="tabular-nums">{peso(viewing.total_amount)}</dd>
                    </div>
                  </dl>
                </section>

                {viewing.notes && (
                  <Section title="Customer notes" icon={Edit}>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{viewing.notes}</p>
                  </Section>
                )}
              </div>

              <footer className="shrink-0 border-t border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-4">
                <Button className={cn("w-full", primaryBtn)} onClick={() => editOrder(viewing)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit order
                </Button>
              </footer>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && deletingId === null && setToDelete(null)}>
        <AlertDialogContent className="border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this order?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete && `Order #${toDelete.order_number} and its items will be permanently deleted. This can’t be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingId !== null} className={cn("border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15")}>
              Keep order
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingId !== null}
              onClick={(event) => {
                event.preventDefault()
                void deleteOrder()
              }}
              className="bg-red-700 text-white hover:bg-red-800"
            >
              {deletingId !== null && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {deletingId !== null ? "Deleting…" : "Delete order"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}