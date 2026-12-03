"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { CheckCircle, ChefHat, Clock, LogIn, Mail, MessageSquare, Phone, Plus, XCircle, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/hooks/use-toast"
import { fetchApi } from "@/lib/api"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { useAuthStore } from "@/store/authStore"
import { cn } from "@/lib/utils"
import TestimonialCta from "@/components/sections/testimonial-cta"

type ReservationStatus = "pending" | "confirmed" | "completed" | "cancelled"

interface Reservation {
  id: number
  name: string
  email: string
  phone: string
  date: string
  time: string
  guests: number
  status: ReservationStatus
  special_requests?: string | null
  allergens?: string | null
  occasion?: string | null
  created_at: string
}

const statuses: { value: ReservationStatus; label: string; icon: LucideIcon; className: string }[] = [
  { value: "pending", label: "Pending", icon: Clock, className: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
  { value: "confirmed", label: "Confirmed", icon: ChefHat, className: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
  { value: "completed", label: "Completed", icon: CheckCircle, className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" },
  { value: "cancelled", label: "Cancelled", icon: XCircle, className: "border-red-400/30 bg-red-400/10 text-red-200" },
]

const tabs = [{ value: "all", label: "All" }, ...statuses.map((s) => ({ value: s.value, label: s.label }))]

/* ============================== helpers ============================== */

// "2026-12-05" must stay Dec 5 in every timezone, so build a local date instead of using new Date(string).
function parseLocalDate(value: string) {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number)
  if (!y || !m || !d) return new Date(value)
  return new Date(y, m - 1, d)
}

function formatTime(value: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? "")
  if (!match) return value
  const hours = Number(match[1])
  const suffix = hours >= 12 ? "PM" : "AM"
  return `${hours % 12 || 12}:${match[2]} ${suffix}`
}

const sortKey = (r: Reservation) => parseLocalDate(r.date).getTime()

/* ============================== small components ============================== */

function StatusBadge({ status }: { status: ReservationStatus }) {
  const info = statuses.find((s) => s.value === status) ?? statuses[0]
  const Icon = info.icon
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        info.className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {info.label}
    </span>
  )
}

function ReservationItem({ reservation: r }: { reservation: Reservation }) {
  const date = parseLocalDate(r.date)
  const dimmed = r.status === "cancelled"

  return (
    <li className="grid grid-cols-[4.25rem_1fr] gap-4 rounded-xl border border-white/10 bg-[#1D1B14] p-4 sm:grid-cols-[5rem_1fr] sm:gap-5 sm:p-5">
      {/* Date block */}
      <div
        className={cn(
          "flex flex-col items-center justify-center self-start rounded-lg border border-[#c7ad78]/25 bg-[#370A06]/60 py-3 text-center",
          dimmed && "opacity-55",
        )}
      >
        <span className="text-xs text-[#c7ad78]">{date.toLocaleDateString("en-US", { month: "short" })}</span>
        <span className="font-display text-3xl font-medium leading-none text-[#f1e9db]">{date.getDate()}</span>
        <span className="mt-1 text-xs text-white/55">{date.toLocaleDateString("en-US", { weekday: "short" })}</span>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h3 className={cn("font-display text-xl font-medium text-[#f1e9db]", dimmed && "line-through decoration-white/30")}>
              {r.guests} {r.guests === 1 ? "guest" : "guests"} at {formatTime(r.time)}
            </h3>
            <p className="mt-0.5 text-sm text-white/60">
              Under {r.name} · Reservation #{r.id}
            </p>
          </div>
          <StatusBadge status={r.status} />
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-white/60">
          <span className="flex min-w-0 items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-white/40" aria-hidden="true" />
            <span className="break-all">{r.email}</span>
          </span>
          <span className="flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 text-white/40" aria-hidden="true" />
            {r.phone}
          </span>
        </div>

        {r.special_requests && (
          <div className="mt-4 flex gap-2.5 border-l-2 border-[#E8A33D]/60 pl-3">
            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#E8A33D]" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-white/50">Note and request</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-white/80">{r.special_requests}</p>
            </div>
          </div>
        )}

        {(r.occasion || r.allergens) && (
          <dl className="mt-4 grid gap-2 border-t border-white/10 pt-4 text-sm sm:grid-cols-2">
            {r.occasion && <div><dt className="text-white/45">Occasion</dt><dd className="text-white/85">{r.occasion}</dd></div>}
            {r.allergens && <div><dt className="text-white/45">Allergens</dt><dd className="whitespace-pre-wrap text-white/85">{r.allergens}</dd></div>}
          </dl>
        )}

        <p className="mt-4 text-xs text-white/40">
          Requested{" "}
          {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
        </p>
      </div>
    </li>
  )
}

function ListSkeleton() {
  return (
    <ul className="space-y-4" aria-busy="true" aria-label="Loading reservations">
      {[0, 1, 2].map((i) => (
        <li key={i} className="grid grid-cols-[4.25rem_1fr] gap-4 rounded-xl border border-white/10 bg-[#1D1B14] p-4 sm:grid-cols-[5rem_1fr] sm:p-5">
          <div className="h-24 animate-pulse rounded-lg bg-white/[0.06]" />
          <div className="space-y-3">
            <div className="h-6 w-2/3 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.06]" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Notice({
  title,
  body,
  children,
}: {
  title: string
  body: string
  children?: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed border-white/15 px-6 py-14 text-center">
      <h2 className="font-display text-2xl font-medium text-[#f1e9db]">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-white/60">{body}</p>
      {children && <div className="mt-6 flex justify-center gap-3">{children}</div>}
    </div>
  )
}

const pageBg = "min-h-screen bg-[#170503] px-4 pb-16 pt-28 text-white sm:pt-32"
const primaryBtn = "bg-[#E8A33D] font-semibold text-[#14130F] hover:bg-[#F2B658]"

/* ============================== page ============================== */

const ReservationsHistory = () => {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<string>("all")

  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)

  const fetchReservations = useCallback(async () => {
    if (!user || !token) {
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError(null)

    try {
      const body = await fetchApi<Reservation[] | { data?: Reservation[] }>("/api/reservations", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      })
      const list = Array.isArray(body) ? body : body?.data
      if (!Array.isArray(list)) throw new Error("The service returned invalid reservation data.")
      setReservations(list)
    } catch (error) {
      const message = getUserFriendlyErrorMessage(error, "Unable to load reservations. Please try again.")
      console.error("Error fetching reservations:", error instanceof Error ? error.name : "Unknown error")
      setLoadError(message)
      toast.error("Couldn’t load reservations", {
        description: message,
        id: "reservation-history-load-error",
      })
    } finally {
      setLoading(false)
    }
  }, [user, token])

  useEffect(() => {
    void fetchReservations()
  }, [fetchReservations])

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: reservations.length }
    for (const r of reservations) result[r.status] = (result[r.status] ?? 0) + 1
    return result
  }, [reservations])

  // Newest reservation date first
  const visible = useMemo(() => {
    const list = activeFilter === "all" ? reservations : reservations.filter((r) => r.status === activeFilter)
    return [...list].sort((a, b) => sortKey(b) - sortKey(a))
  }, [reservations, activeFilter])

  /* ---------- signed-out ---------- */

  if (!loading && (!user || !token)) {
    return (
      <div className={cn(pageBg, "flex items-center justify-center")}>
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#1D1B14] p-8 text-center sm:p-10">
          <h1 className="font-display text-3xl font-medium text-[#f1e9db]">Sign in to see your reservations</h1>
          <p className="mt-3 text-sm leading-6 text-white/60">
            Your upcoming and past table reservations will appear here.
          </p>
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

  /* ---------- signed-in ---------- */

  return (
    <div className={pageBg}>
      <div className="mx-auto w-full max-w-4xl">
        <header className="flex flex-col gap-5 border-b border-[#c7ad78]/20 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-4xl font-medium text-[#f1e9db]">Your reservations</h1>
            <p className="mt-2 text-sm text-white/60">Signed in as {user?.name ?? "your account"}</p>
          </div>
          <Button asChild className={cn("h-11 self-start px-5 sm:self-auto", primaryBtn)}>
            <Link href="/reservations">
              <Plus className="mr-2 h-4 w-4" />
              New reservation
            </Link>
          </Button>
        </header>

        {/* Status filter */}
        <div className="-mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div role="tablist" aria-label="Filter by status" className="flex w-max gap-2">
            {tabs.map((tab) => {
              const active = activeFilter === tab.value
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab.value)}
                  className={cn(
                    "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]",
                    active
                      ? "border-[#E8A33D] bg-[#E8A33D] font-semibold text-[#14130F]"
                      : "border-white/15 text-white/70 hover:bg-white/5",
                  )}
                >
                  {tab.label}
                  <span className={cn("text-xs tabular-nums", active ? "text-[#14130F]/70" : "text-white/40")}>
                    {counts[tab.value] ?? 0}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Content */}
        <div className="mt-6">
          {loading ? (
            <ListSkeleton />
          ) : loadError ? (
            <Notice title="We couldn’t load your reservations" body={loadError}>
              <Button onClick={() => void fetchReservations()} disabled={loading} className={primaryBtn}>
                Try again
              </Button>
            </Notice>
          ) : visible.length === 0 ? (
            reservations.length === 0 ? (
              <Notice
                title="No reservations yet"
                body="Book a table and enjoy Swagat’s Indian cuisine. Your bookings will show up here."
              >
                <Button asChild className={primaryBtn}>
                  <Link href="/reservations">Reserve a table</Link>
                </Button>
              </Notice>
            ) : (
              <Notice
                title={`No ${activeFilter} reservations`}
                body="Nothing matches this filter. Show all reservations to see everything."
              >
                <Button
                  variant="outline"
                  onClick={() => setActiveFilter("all")}
                  className="border-white/20 bg-transparent text-white/80 hover:bg-white/5 hover:text-white"
                >
                  Show all
                </Button>
              </Notice>
            )
          ) : (
            <ul className="space-y-4">
              {visible.map((reservation) => (
                <ReservationItem key={reservation.id} reservation={reservation} />
              ))}
            </ul>
          )}
        </div>
        <TestimonialCta />
      </div>
    </div>
  )
}

export default ReservationsHistory