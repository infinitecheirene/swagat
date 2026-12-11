"use client"

import type React from "react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import Image from "next/image"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Loader2, Mail, MapPin, Minus, Package, Phone, Plus, Save, Trash2, User, CreditCard, FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { ErrorState } from "@/components/ui/error-state"
import { AdminFormSkeleton } from "@/components/admin/loading-skeletons"
import { cn } from "@/lib/utils"

/* ============================== types & config ============================== */

const MIN_DISH_QUANTITY = 1
const MAX_DISH_QUANTITY = 10

interface OrderItem {
  id: number
  name: string
  description: string | null
  price: number
  original_price?: number
  discount_amount?: number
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
  delivery_address: string
  delivery_city: string
  delivery_zip_code: string
  payment_method: string
  payment_reference_number?: string | null
  payment_status?: string
  delivery_option: "delivery" | "pickup"
  estimated_delivery_minutes: number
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

// Same status colours as the orders list
const orderStatuses: { value: OrderStatus; label: string; className: string }[] = [
  { value: "pending", label: "Pending", className: "bg-amber-500/15 text-amber-800" },
  { value: "confirmed", label: "Confirmed", className: "bg-blue-600/10 text-blue-800" },
  { value: "preparing", label: "Preparing", className: "bg-orange-500/15 text-orange-800" },
  { value: "ready", label: "Ready", className: "bg-emerald-600/10 text-emerald-800" },
  { value: "delivered", label: "Delivered", className: "bg-green-700/15 text-green-900" },
  { value: "cancelled", label: "Cancelled", className: "bg-red-600/10 text-red-800" },
]
// The normal life of an order, in sequence. "cancelled" sits outside it.
const statusFlow = orderStatuses.filter((s) => s.value !== "cancelled")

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

/* same palette as the orders and products admin pages */
const primaryBtn = "bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
const outlineBtn = "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
const inputCls =
  "border-[#c7ad78]/50 bg-[#fffdf8] text-[#370a06] placeholder:text-[#9b8068] focus-visible:ring-[#9b552d]"
const popoverCls = "border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] shadow-xl"
const itemCls = "focus:bg-[#c7ad78]/20 focus:text-[#370a06]"

/* ============================== helpers ============================== */

const peso = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? Number.parseFloat(v) : (v ?? 0)
  return `₱${(Number.isFinite(n) ? n : 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const statusInfo = (s: string) => orderStatuses.find((x) => x.value === s)

const statusLabel = (status: OrderStatus, option: Order["delivery_option"]) =>
  status === "delivered" && option === "pickup" ? "Picked up" : (statusInfo(status)?.label ?? status)

function getOrderTotals(items: OrderItem[], deliveryFee: number) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.original_price ?? item.price) * item.quantity, 0)
  const discount = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.original_price ?? item.price) - Number(item.price)) * item.quantity,
    0,
  )
  const taxableSubtotal = Math.max(0, subtotal - discount)
  const vat = Math.round(taxableSubtotal * 0.12 * 100) / 100
  const serviceCharge = Math.round(taxableSubtotal * 0.1 * 100) / 100

  return {
    subtotal,
    discount_amount: discount,
    vat_amount: vat,
    service_charge: serviceCharge,
    total_amount: taxableSubtotal + vat + serviceCharge + deliveryFee,
  }
}

/* ============================== small components ============================== */

function Section({
  title,
  icon: Icon,
  hint,
  children,
}: {
  title: string
  icon: typeof User
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5">
      <div className="mb-4">
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#370a06]">
          <Icon className="h-4 w-4 text-[#9b552d]" />
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-sm text-[#7a6350]">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium text-[#370a06]">
        {label}
      </Label>
      {children}
    </div>
  )
}

function StatusBadge({ status, option }: { status: OrderStatus; option: Order["delivery_option"] }) {
  const info = statusInfo(status)
  return (
    <Badge variant="secondary" className={cn("whitespace-nowrap px-2 text-xs font-medium", info?.className)}>
      {statusLabel(status, option)}
    </Badge>
  )
}

/* ============================== page ============================== */

export default function EditOrderPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [order, setOrder] = useState<Order | null>(null)
  const savedSnapshot = useRef<string>("")

  // The URL segment is the order number, e.g. /admin/order/ORD-20260001/edit
  const orderNumber = Array.isArray(params.id) ? params.id[0] : params.id

  useEffect(() => {
    const fetchOrder = async () => {
      setLoading(true)
      setLoadError(null)
      setOrder(null)

      try {
        const token = localStorage.getItem("auth_token")
        if (!token) {
          setLoadError("Please sign in to access this order.")
          router.push("/login")
          return
        }

        const controller = new AbortController()
        const timeoutId = window.setTimeout(() => controller.abort(), 15000)
        let response: Response
        try {
          response = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
            headers: { Authorization: `Bearer ${token}`, "X-Admin-Request": "true" },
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
        if (!result.success) throw new Error(result.message || "Failed to fetch order")

        const loaded: Order = {
          ...result.data,
          delivery_address: result.data.delivery_address || "",
          delivery_city: result.data.delivery_city || "",
          delivery_zip_code: result.data.delivery_zip_code || "",
          subtotal: Number(result.data.subtotal) || 0,
          discount_amount: Number(result.data.discount_amount) || 0,
          vat_amount: Number(result.data.vat_amount) || 0,
          service_charge: Number(result.data.service_charge) || 0,
          delivery_fee: Number(result.data.delivery_fee) || 0,
          total_amount: Number(result.data.total_amount) || 0,
          items: Array.isArray(result.data.items) ? result.data.items : [],
        }
        savedSnapshot.current = JSON.stringify(loaded)
        setOrder(loaded)
      } catch (error: unknown) {
        console.error("Failed to load order", { name: error instanceof Error ? error.name : "UnknownError" })
        setLoadError(getUserFriendlyErrorMessage(error, "Unable to load order details."))
      } finally {
        setLoading(false)
      }
    }

    if (orderNumber) {
      void fetchOrder()
    } else {
      setLoadError("The order number is missing from this page URL.")
      setLoading(false)
    }
  }, [orderNumber, router, loadAttempt])

  const isDirty = order ? JSON.stringify(order) !== savedSnapshot.current : false

  const handleSave = async () => {
    if (!order) return

    setSaving(true)
    try {
      const token = localStorage.getItem("auth_token")
      if (!token) throw new Error("Authentication token not found")

      // The numeric id is still used for writes; the order number only drives the page URL.
      const response = await fetch(`/api/orders/${order.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-Admin-Request": "true",
        },
        body: JSON.stringify({
          customer_name: order.customer_name,
          customer_email: order.customer_email,
          customer_phone: order.customer_phone,
          delivery_address: order.delivery_address,
          delivery_city: order.delivery_city,
          delivery_zip_code: order.delivery_zip_code,
          payment_method: order.payment_method,
          status: order.status,
          delivery_fee: order.delivery_fee,
          notes: order.notes,
          items: order.items.map((item) => ({ id: item.id, quantity: item.quantity })),
        }),
      })

      const result = await response.json()
      if (!response.ok) throw new Error(result.message || "Failed to update order")

      toast({ title: "Order saved", description: `Order #${order.order_number} was updated.` })
      router.push("/admin/order")
    } catch (error: unknown) {
      console.error("Error updating order:", error)
      toast({
        variant: "destructive",
        title: "Couldn’t save order",
        description: getUserFriendlyErrorMessage(error, "Failed to update order."),
      })
    } finally {
      setSaving(false)
    }
  }

  const updateItemQuantity = (itemIndex: number, newQuantity: number) => {
    if (!order || newQuantity < MIN_DISH_QUANTITY || newQuantity > MAX_DISH_QUANTITY) return
    const updatedItems = [...order.items]
    updatedItems[itemIndex] = { ...updatedItems[itemIndex], quantity: newQuantity }
    setOrder({ ...order, items: updatedItems, ...getOrderTotals(updatedItems, order.delivery_fee) })
  }

  const removeItem = (itemIndex: number) => {
    if (!order) return
    if (order.items.length <= 1) {
      toast({
        variant: "destructive",
        title: "Keep one dish",
        description: "An order must contain at least one dish.",
      })
      return
    }
    const updatedItems = order.items.filter((_, index) => index !== itemIndex)
    setOrder({ ...order, items: updatedItems, ...getOrderTotals(updatedItems, order.delivery_fee) })
  }

  if (loading) return <AdminFormSkeleton />

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <ErrorState
          title={loadError ? "Couldn’t load order" : "Order not found"}
          description={loadError || `No order matches “${orderNumber}”. It may have been deleted.`}
          onRetry={loadError ? () => setLoadAttempt((attempt) => attempt + 1) : undefined}
        />
        <Button variant="outline" onClick={() => router.push("/admin/order")} className={cn("mx-auto flex", outlineBtn)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to orders
        </Button>
      </div>
    )
  }

  const isPickup = order.delivery_option === "pickup"
  const isCancelled = order.status === "cancelled"
  const currentStep = statusFlow.findIndex((s) => s.value === order.status)
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)

  const saveButton = (
    <Button onClick={handleSave} disabled={saving || !isDirty} className={primaryBtn}>
      {saving ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving…
        </>
      ) : (
        <>
          <Save className="mr-2 h-4 w-4" />
          Save changes
        </>
      )}
    </Button>
  )

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-24 lg:pb-0">
      {/* HEADER */}
      <header className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5 sm:p-6">
        <button
          type="button"
          onClick={() => router.push("/admin/order")}
          className="mb-4 inline-flex items-center gap-1.5 rounded text-sm text-[#7a6350] hover:text-[#370a06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
        >
          <ArrowLeft className="h-4 w-4" />
          All orders
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-3xl font-semibold text-[#370a06]">Order #{order.order_number}</h1>
              <StatusBadge status={order.status} option={order.delivery_option} />
            </div>
            <p className="mt-2 text-sm text-[#7a6350]">
              Placed{" "}
              {new Date(order.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "2-digit",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}{" "}
              · {isPickup ? "Pick-up" : "Delivery"} · Estimate {order.estimated_delivery_minutes || 45} min
            </p>
          </div>
          <div className="hidden sm:block">{saveButton}</div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* LEFT: editable sections */}
        <div className="min-w-0 space-y-6">
          <Section title="Status" icon={Package} hint="Move the order along as the kitchen works on it.">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {statusFlow.map((step, index) => {
                const active = order.status === step.value
                const done = !isCancelled && currentStep > index
                return (
                  <button
                    key={step.value}
                    type="button"
                    onClick={() => setOrder({ ...order, status: step.value })}
                    aria-pressed={active}
                    className={cn(
                      "rounded-md border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]",
                      active
                        ? "border-[#370a06] bg-[#370a06] text-[#fffdf8]"
                        : done
                          ? "border-[#c7ad78]/50 bg-[#c7ad78]/20 text-[#370a06] hover:bg-[#c7ad78]/30"
                          : "border-[#c7ad78]/50 bg-[#fffdf8] text-[#7a6350] hover:bg-[#c7ad78]/15",
                    )}
                  >
                    {statusLabel(step.value, order.delivery_option)}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => setOrder({ ...order, status: "cancelled" })}
              aria-pressed={isCancelled}
              className={cn(
                "mt-3 rounded-md border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600/40",
                isCancelled ? "border-red-700 bg-red-700 text-white" : "border-red-200 bg-[#fffdf8] text-red-700 hover:bg-red-50",
              )}
            >
              Cancel order
            </button>
          </Section>

          <Section
            title="Dishes"
            icon={Package}
            hint={`${order.items.length} ${order.items.length === 1 ? "dish" : "dishes"} · ${itemCount} ${itemCount === 1 ? "item" : "items"} in total`}
          >
            <ul className="divide-y divide-[#c7ad78]/25">
              {order.items.map((item, index) => (
                <li key={`${item.id}-${index}`} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#c7ad78]/30 bg-[#f7f2e8]">
                    <Image
                      src={item.image_url || "/placeholder-food.jpg"}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 basis-40">
                    <p className="font-medium text-[#370a06]">{item.name}</p>
                    <p className="text-xs text-[#7a6350]">
                      {[item.category, item.is_spicy ? "Spicy" : null, item.vegan_option ? "Vegan" : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-0.5 text-sm tabular-nums text-[#7a6350]">{peso(item.price)} each</p>
                  </div>

                  <div className="flex items-center gap-1.5" role="group" aria-label={`Quantity for ${item.name}`}>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => updateItemQuantity(index, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      aria-label="Decrease quantity"
                      className={cn("h-9 w-9", outlineBtn)}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <Input
                      type="number"
                      inputMode="numeric"
                      value={item.quantity}
                      onChange={(e) => updateItemQuantity(index, Number.parseInt(e.target.value) || 0)}
                      className={cn(inputCls, "h-9 w-14 text-center tabular-nums")}
                      min={MIN_DISH_QUANTITY}
                      max={MAX_DISH_QUANTITY}
                      aria-label="Quantity"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => updateItemQuantity(index, item.quantity + 1)}
                      disabled={item.quantity >= MAX_DISH_QUANTITY}
                      aria-label="Increase quantity"
                      className={cn("h-9 w-9", outlineBtn)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <p className="w-24 text-right font-semibold tabular-nums text-[#370a06]">{peso(item.price * item.quantity)}</p>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(index)}
                    aria-label={`Remove ${item.name}`}
                    className="h-9 w-9 text-[#9b8068] hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Customer" icon={User} hint="Who to contact about this order.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="customer_name">
                <Input
                  id="customer_name"
                  value={order.customer_name}
                  onChange={(e) => setOrder({ ...order, customer_name: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Phone number" htmlFor="customer_phone">
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b8068]" />
                  <Input
                    id="customer_phone"
                    type="tel"
                    value={order.customer_phone}
                    onChange={(e) => setOrder({ ...order, customer_phone: e.target.value })}
                    className={cn("pl-9", inputCls)}
                  />
                </div>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Email" htmlFor="customer_email">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b8068]" />
                    <Input
                      id="customer_email"
                      type="email"
                      value={order.customer_email}
                      onChange={(e) => setOrder({ ...order, customer_email: e.target.value })}
                      className={cn("pl-9", inputCls)}
                    />
                  </div>
                </Field>
              </div>
            </div>
          </Section>

          <Section
            title={isPickup ? "Pick-up details" : "Delivery address"}
            icon={MapPin}
            hint={isPickup ? "This order is for pick-up, so an address is optional." : "Where the rider should go."}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Street address" htmlFor="delivery_address">
                  <Textarea
                    id="delivery_address"
                    value={order.delivery_address}
                    onChange={(e) => setOrder({ ...order, delivery_address: e.target.value })}
                    rows={3}
                    className={cn(inputCls, "resize-none")}
                    placeholder="House or unit number, street, barangay"
                  />
                </Field>
              </div>
              <Field label="City" htmlFor="delivery_city">
                <Input
                  id="delivery_city"
                  value={order.delivery_city}
                  onChange={(e) => setOrder({ ...order, delivery_city: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="ZIP code" htmlFor="delivery_zip_code">
                <Input
                  id="delivery_zip_code"
                  value={order.delivery_zip_code}
                  onChange={(e) => setOrder({ ...order, delivery_zip_code: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
          </Section>

          <Section title="Payment" icon={CreditCard} hint="How the customer pays.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Payment method" htmlFor="payment_method">
                <Select value={order.payment_method} onValueChange={(value) => setOrder({ ...order, payment_method: value })}>
                  <SelectTrigger id="payment_method" className={inputCls}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className={popoverCls}>
                    {paymentMethods.map((method) => (
                      <SelectItem key={method.value} value={method.value} className={itemCls}>
                        {method.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-[#370a06]">Reference number</p>
                <p className="flex h-10 items-center text-sm text-[#7a6350]">
                  {order.payment_reference_number || "Not provided"}
                  {order.payment_status && <span className="ml-2 text-xs text-[#9b8068]">· {order.payment_status}</span>}
                </p>
              </div>
            </div>
          </Section>

          <Section title="Notes" icon={FileText} hint="Allergies, requests, or delivery instructions.">
            <Textarea
              aria-label="Order notes"
              placeholder="Add a note for the kitchen or rider"
              value={order.notes || ""}
              onChange={(e) => setOrder({ ...order, notes: e.target.value })}
              rows={4}
              className={cn(inputCls, "resize-none")}
            />
          </Section>
        </div>

        {/* RIGHT: summary, styled like the dark KPI tile on the list page */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-xl bg-[#370a06] p-6 text-[#f3e8d6]">
            <p className="font-serif text-lg font-semibold text-[#f2d69b]">Order summary</p>
            <p className="mt-0.5 text-xs text-[#e9dfd0]/70">
              #{order.order_number} · {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>

            <ul className="mt-5 space-y-2 border-t border-[#c7ad78]/25 pt-4 text-sm">
              {order.items.map((item, index) => (
                <li key={`${item.id}-${index}`} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate text-[#e9dfd0]">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="tabular-nums">{peso(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-[#c7ad78]/25 pt-4 text-sm text-[#e9dfd0]">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{peso(order.subtotal)}</dd>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">−{peso(order.discount_amount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>VAT (12%)</dt>
                <dd className="tabular-nums">{peso(order.vat_amount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Service charge (10%)</dt>
                <dd className="tabular-nums">{peso(order.service_charge)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt>
                  <label htmlFor="delivery_fee">Delivery fee</label>
                </dt>
                <dd className="flex items-center gap-1">
                  <span aria-hidden="true">₱</span>
                  <Input
                    id="delivery_fee"
                    type="number"
                    inputMode="decimal"
                    value={order.delivery_fee}
                    onChange={(e) => {
                      const newDeliveryFee = Number.parseFloat(e.target.value) || 0
                      setOrder({
                        ...order,
                        delivery_fee: newDeliveryFee,
                        ...getOrderTotals(order.items, newDeliveryFee),
                      })
                    }}
                    className="h-8 w-24 border-[#c7ad78]/40 bg-[#fffdf8] text-right text-sm tabular-nums text-[#370a06] focus-visible:ring-[#f2d69b]"
                    step="0.01"
                    min="0"
                  />
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-baseline justify-between border-t border-[#c7ad78]/25 pt-4">
              <span className="text-sm">Total</span>
              <span className="font-serif text-3xl font-semibold tabular-nums text-[#f2d69b]">{peso(order.total_amount)}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile / tablet save bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-[#c7ad78]/30 bg-[#fffdf8]/95 px-4 py-3 backdrop-blur sm:hidden">
        <div>
          <p className="text-xs text-[#7a6350]">Total</p>
          <p className="font-serif text-lg font-semibold tabular-nums text-[#370a06]">{peso(order.total_amount)}</p>
        </div>
        {saveButton}
      </div>
    </div>
  )
}