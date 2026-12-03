"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { AlertCircle, CalendarPlus, CheckCircle2, ChevronLeft, ChevronRight, Info, Loader2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

/* ============================== types & constants ============================== */

type ReservationStatus = "pending" | "confirmed" | "cancelled"
type ViewMode = "month" | "week" | "day" | "list"

interface Reservation {
  id: number
  name: string
  email: string
  phone: string
  date: string
  time: string
  guests: number
  special_requests?: string
  status: ReservationStatus
  created_at: string
  reservation_fee_paid: boolean
  payment_method?: string
  payment_reference?: string
  payment_screenshot?: string
}

type ToastKind = "success" | "error" | "info"
interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "",
  guests: 2,
  special_requests: "",
  status: "pending" as ReservationStatus,
}
type FormErrors = Partial<Record<"name" | "email" | "date" | "time" | "guests", string>>

const VIEWS: { id: ViewMode; label: string }[] = [
  { id: "month", label: "Month" },
  { id: "week", label: "Week" },
  { id: "day", label: "Day" },
  { id: "list", label: "List" },
]

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

const statusStyles: Record<ReservationStatus, { label: string; chip: string; dot: string }> = {
  pending: { label: "Pending", chip: "bg-[#c7ad78]/30 text-[#5c3d0e]", dot: "bg-[#c7ad78]" },
  confirmed: { label: "Confirmed", chip: "bg-[#370a06] text-[#f2d69b]", dot: "bg-[#370a06]" },
  cancelled: { label: "Cancelled", chip: "bg-gray-200 text-gray-500 line-through", dot: "bg-gray-400" },
}

const outlineBtn = "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
const primaryBtn = "bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"

/* ============================== date helpers (local time) ============================== */

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

const fromKey = (key: string) => {
  const [y, m, d] = key.substring(0, 10).split("-").map(Number)
  return new Date(y, m - 1, d)
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const startOfWeek = (d: Date) => addDays(d, -d.getDay())

const formatLongDate = (key: string) =>
  fromKey(key).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })

function formatTime(time?: string) {
  if (!time) return ""
  const [h, m = "00"] = time.split(":")
  const hour = parseInt(h, 10)
  if (Number.isNaN(hour)) return time
  return `${hour % 12 || 12}:${m.substring(0, 2)} ${hour >= 12 ? "PM" : "AM"}`
}

function buildMonthCells(month: Date) {
  const lead = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = Array(lead).fill(null)
  for (let day = 1; day <= total; day++) cells.push(new Date(month.getFullYear(), month.getMonth(), day))
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

/* ============================== api + errors ============================== */

class ApiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.status = status
  }
}

async function request(url: string, init?: RequestInit) {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    throw new ApiError("Can’t reach the server. Check your connection and try again.")
  }

  let body: any = null
  try {
    body = await res.json()
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new ApiError("Your session has expired. Log in again to continue.", res.status)
    }
    if (res.status >= 500) {
      throw new ApiError("The server ran into a problem. Try again in a moment.", res.status)
    }
    throw new ApiError(body?.message || `Request failed (${res.status})`, res.status)
  }
  return body
}

/* ============================== toasts (no dependencies) ============================== */

function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current++
      setToasts((t) => [...t.slice(-3), { id, kind, message }])
      window.setTimeout(() => dismiss(id), kind === "error" ? 6000 : 4000)
    },
    [dismiss]
  )

  const toast = useMemo(
    () => ({
      success: (m: string) => push("success", m),
      error: (m: string) => push("error", m),
      info: (m: string) => push("info", m),
    }),
    [push]
  )

  return { toasts, toast, dismiss }
}

function ToastViewport({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  const icon = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0 text-[#c7ad78]" />,
    error: <AlertCircle className="h-5 w-5 shrink-0 text-[#f0a090]" />,
    info: <Info className="h-5 w-5 shrink-0 text-[#c7ad78]" />,
  }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg",
            t.kind === "error"
              ? "border-[#9b2c1f] bg-[#4a1410] text-[#fde7e2]"
              : "border-[#c7ad78]/30 bg-[#1a0806] text-[#f3e8d6]"
          )}
        >
          {icon[t.kind]}
          <p className="flex-1 leading-snug">{t.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7ad78]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

/* ============================== small components ============================== */

function StatusPill({ status }: { status: ReservationStatus }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium", statusStyles[status].chip)}>
      {statusStyles[status].label}
    </span>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-[#7a6350]">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-[#370a06]">{children}</dd>
    </div>
  )
}

function FormField({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-[#370a06]">{label}</span>
      {children}
      {error && <span className="block text-xs text-[#9b2c1f]">{error}</span>}
    </label>
  )
}

function ReservationRow({
  r,
  onOpen,
  detailed = false,
}: {
  r: Reservation
  onOpen: (r: Reservation) => void
  detailed?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(r)}
      className="flex w-full items-start gap-3 px-1 py-3 text-left transition-colors hover:bg-[#f7f2e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9b552d]"
    >
      <span className="w-[4.5rem] shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-[#370a06]">
        {formatTime(r.time)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-[#370a06]">{r.name}</span>
        <span className="block text-xs text-[#7a6350]">
          {r.guests} {r.guests === 1 ? "guest" : "guests"}
          {detailed && r.phone ? ` · ${r.phone}` : ""}
        </span>
        {detailed && r.special_requests && (
          <span className="mt-1 block text-xs italic text-[#7a6350]">“{r.special_requests}”</span>
        )}
      </span>
      <StatusPill status={r.status} />
    </button>
  )
}

function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <p className="font-serif text-lg font-semibold text-[#370a06]">{title}</p>
      <div className="mt-3">{children}</div>
    </div>
  )
}

/* ============================== skeletons ============================== */

const bone = "animate-pulse rounded bg-[#c7ad78]/25"

function ContentSkeleton({ view }: { view: ViewMode }) {
  if (view === "month") {
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]" aria-busy="true" aria-label="Loading reservations">
        <div className="overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
          <div className="h-9 border-b border-[#c7ad78]/30 bg-[#f7f2e8]" />
          <div className="grid grid-cols-7 gap-px bg-[#c7ad78]/25">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="min-h-[3.5rem] bg-[#fffdf8] p-2 sm:min-h-[6.5rem]">
                <div className={cn(bone, "h-5 w-5 rounded-full")} />
                {i % 4 === 1 && <div className={cn(bone, "mt-2 hidden h-4 w-full sm:block")} />}
              </div>
            ))}
          </div>
        </div>
        <div className="hidden space-y-3 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5 xl:block">
          <div className={cn(bone, "h-6 w-3/4")} />
          <div className={cn(bone, "h-4 w-1/3")} />
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn(bone, "h-12 w-full")} />
          ))}
        </div>
      </div>
    )
  }

  if (view === "week") {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7" aria-busy="true" aria-label="Loading reservations">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-3">
            <div className={cn(bone, "h-8 w-full")} />
            <div className={cn(bone, "h-14 w-full")} />
            {i % 2 === 0 && <div className={cn(bone, "h-14 w-full")} />}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="divide-y divide-[#c7ad78]/25 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5" aria-busy="true" aria-label="Loading reservations">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-3">
          <div className={cn(bone, "h-5 w-16")} />
          <div className="flex-1 space-y-2">
            <div className={cn(bone, "h-4 w-1/3")} />
            <div className={cn(bone, "h-3 w-1/5")} />
          </div>
          <div className={cn(bone, "h-5 w-20 rounded-full")} />
        </div>
      ))}
    </div>
  )
}

/* ============================== page ============================== */

export default function ReservationsAdmin() {
  const { toasts, toast, dismiss } = useToasts()

  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [view, setView] = useState<ViewMode>("month")
  const [cursor, setCursor] = useState(() => new Date())
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "all">("all")

  const [active, setActive] = useState<Reservation | null>(null)
  const [toDelete, setToDelete] = useState<Reservation | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [isAdding, setIsAdding] = useState(false)
  const [formData, setFormData] = useState(emptyForm)
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)

  // remember the chosen view
  useEffect(() => {
    try {
      const saved = localStorage.getItem("reservations:view") as ViewMode | null
      if (saved && VIEWS.some((v) => v.id === saved)) setView(saved)
    } catch {
      /* storage unavailable */
    }
  }, [])

  const changeView = (next: ViewMode) => {
    setView(next)
    try {
      localStorage.setItem("reservations:view", next)
    } catch {
      /* ignore */
    }
  }

  const getAuthHeaders = useCallback(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null
    const headers: Record<string, string> = { "Content-Type": "application/json" }
    if (token) headers.Authorization = `Bearer ${token}`
    return headers
  }, [])

  const fetchReservations = useCallback(
    async (showSkeleton = false) => {
      if (showSkeleton) setLoading(true)
      try {
        setLoadError(null)
        const body = await request("/api/reservations", { headers: getAuthHeaders() })
        const list = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : []
        setReservations(list)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not load reservations"
        setLoadError(message)
        if (!showSkeleton) toast.error(message)
      } finally {
        setLoading(false)
      }
    },
    [getAuthHeaders, toast]
  )

  useEffect(() => {
    fetchReservations(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---------- derived data ---------- */

  const byDay = useMemo(() => {
    const map = new Map<string, Reservation[]>()
    for (const r of reservations) {
      const key = r.date.substring(0, 10)
      map.set(key, [...(map.get(key) ?? []), r])
    }
    for (const list of map.values()) list.sort((a, b) => (a.time || "").localeCompare(b.time || ""))
    return map
  }, [reservations])

  const todayKey = toKey(new Date())
  const selectedKey = toKey(cursor)
  const weekStart = useMemo(() => startOfWeek(cursor), [cursor])
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])
  const monthCells = useMemo(() => buildMonthCells(cursor), [cursor])

  const title = useMemo(() => {
    if (view === "week") {
      const end = addDays(weekStart, 6)
      const sameMonth = weekStart.getMonth() === end.getMonth()
      const a = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      const b = end.toLocaleDateString("en-US", sameMonth ? { day: "numeric", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" })
      return `${a} – ${b}`
    }
    if (view === "day") return cursor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    return cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })
  }, [view, cursor, weekStart])

  const visible = useMemo(() => {
    const monthPrefix = selectedKey.substring(0, 7)
    const weekKeys = new Set(weekDays.map(toKey))
    return reservations.filter((r) => {
      const key = r.date.substring(0, 10)
      if (view === "day") return key === selectedKey
      if (view === "week") return weekKeys.has(key)
      return key.startsWith(monthPrefix)
    })
  }, [reservations, view, selectedKey, weekDays])

  const pendingCount = visible.filter((r) => r.status === "pending").length
  const rangeLabel = view === "day" ? "today’s" : view === "week" ? "this week’s" : "this month’s"

  /* ---------- navigation ---------- */

  const shift = (dir: 1 | -1) => {
    if (view === "week") setCursor(addDays(cursor, 7 * dir))
    else if (view === "day") setCursor(addDays(cursor, dir))
    else setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1))
  }

  const prevLabel = view === "day" ? "Previous day" : view === "week" ? "Previous week" : "Previous month"
  const nextLabel = view === "day" ? "Next day" : view === "week" ? "Next week" : "Next month"

  const openDay = (date: Date) => {
    setCursor(date)
    changeView("day")
  }

  /* ---------- actions ---------- */

  const openNew = (dateKey?: string) => {
    setFormData({ ...emptyForm, date: dateKey ?? selectedKey })
    setFormErrors({})
    setIsAdding(true)
  }

  function validate(): FormErrors {
    const errors: FormErrors = {}
    if (!formData.name.trim()) errors.name = "Enter the guest’s name."
    if (formData.email && !/^\S+@\S+\.\S+$/.test(formData.email)) errors.email = "Enter a valid email address."
    if (!formData.date) errors.date = "Choose a date."
    if (!formData.time) errors.time = "Choose a time."
    if (!formData.guests || formData.guests < 1 || formData.guests > 20) errors.guests = "Enter 1 to 20 guests."
    return errors
  }

  async function handleCreate() {
    const errors = validate()
    setFormErrors(errors)
    if (Object.keys(errors).length) {
      toast.error("Fix the highlighted fields and try again.")
      return
    }

    setSaving(true)
    try {
      await request("/api/reservations", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      })
      toast.success(`Reservation created for ${formData.name.trim()}.`)
      setIsAdding(false)
      setCursor(fromKey(formData.date))
      await fetchReservations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The reservation couldn’t be created.")
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(r: Reservation, status: ReservationStatus) {
    if (status === r.status) return
    const previous = r.status

    // optimistic update, rolled back if the request fails
    const apply = (s: ReservationStatus) => {
      setReservations((list) => list.map((x) => (x.id === r.id ? { ...x, status: s } : x)))
      setActive((cur) => (cur && cur.id === r.id ? { ...cur, status: s } : cur))
    }
    apply(status)

    try {
      await request(`/api/reservations/${r.id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status }),
      })
      toast.success(`${r.name}’s reservation is now ${statusStyles[status].label.toLowerCase()}.`)
    } catch (err) {
      apply(previous)
      toast.error(err instanceof Error ? err.message : "The status couldn’t be updated.")
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await request(`/api/reservations/${toDelete.id}`, { method: "DELETE", headers: getAuthHeaders() })
      setReservations((list) => list.filter((x) => x.id !== toDelete.id))
      toast.success(`Deleted ${toDelete.name}’s reservation.`)
      setToDelete(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The reservation couldn’t be deleted.")
    } finally {
      setDeleting(false)
    }
  }

  /* ---------- views ---------- */

  const monthView = (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="min-w-0 overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
        <div className="grid grid-cols-7 border-b border-[#c7ad78]/30 bg-[#f7f2e8]">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2 text-center text-xs font-medium text-[#7a6350]">
              <span className="hidden sm:inline">{d}</span>
              <span className="sm:hidden">{d[0]}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-px bg-[#c7ad78]/25">
          {monthCells.map((date, i) => {
            if (!date) return <div key={`pad-${i}`} className="min-h-[3.5rem] bg-[#f7f2e8]/70 sm:min-h-[6.5rem]" />

            const key = toKey(date)
            const list = byDay.get(key) ?? []
            const isToday = key === todayKey
            const isSelected = key === selectedKey

            return (
              <div
                key={key}
                onClick={() => setCursor(date)}
                className={cn(
                  "min-h-[3.5rem] min-w-0 cursor-pointer bg-[#fffdf8] p-1 transition-colors hover:bg-[#f7f2e8] sm:min-h-[6.5rem] sm:p-2",
                  isSelected && "bg-[#c7ad78]/10 ring-2 ring-inset ring-[#370a06]"
                )}
              >
                <button
                  type="button"
                  onClick={() => setCursor(date)}
                  aria-label={`${formatLongDate(key)}, ${list.length} reservations`}
                  aria-current={isToday ? "date" : undefined}
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] sm:h-7 sm:w-7 sm:text-sm",
                    isToday ? "bg-[#370a06] text-[#f2d69b]" : "text-[#370a06]"
                  )}
                >
                  {date.getDate()}
                </button>

                {list.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                    {list.slice(0, 4).map((r) => (
                      <span key={r.id} className={cn("h-1.5 w-1.5 rounded-full", statusStyles[r.status].dot)} />
                    ))}
                  </div>
                )}

                <div className="mt-1 hidden space-y-1 sm:block">
                  {list.slice(0, 2).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setActive(r)
                      }}
                      className={cn(
                        "block w-full truncate rounded px-1.5 py-0.5 text-left text-xs font-medium transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]",
                        statusStyles[r.status].chip
                      )}
                    >
                      {formatTime(r.time).replace(" ", "").toLowerCase()} {r.name}
                    </button>
                  ))}
                  {list.length > 2 && <p className="px-1 text-xs text-[#7a6350]">+{list.length - 2} more</p>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[#c7ad78]/30 px-4 py-3 text-xs text-[#7a6350]">
          {(Object.keys(statusStyles) as ReservationStatus[]).map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-full", statusStyles[s].dot)} />
              {statusStyles[s].label}
            </span>
          ))}
        </div>
      </section>

      <aside className="min-w-0 self-start rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5">
        <h3 className="font-serif text-lg font-semibold text-[#370a06]">{formatLongDate(selectedKey)}</h3>
        <p className="mt-0.5 text-sm text-[#7a6350]">
          {(byDay.get(selectedKey) ?? []).length === 0
            ? "No reservations"
            : `${(byDay.get(selectedKey) ?? []).length} reservation${(byDay.get(selectedKey) ?? []).length === 1 ? "" : "s"}`}
        </p>

        {(byDay.get(selectedKey) ?? []).length > 0 ? (
          <div className="mt-3 divide-y divide-[#c7ad78]/25">
            {(byDay.get(selectedKey) ?? []).map((r) => (
              <ReservationRow key={r.id} r={r} onOpen={setActive} />
            ))}
          </div>
        ) : (
          <Button variant="outline" onClick={() => openNew(selectedKey)} className={cn("mt-4 w-full", outlineBtn)}>
            Add a reservation for this day
          </Button>
        )}
      </aside>
    </div>
  )

  const weekView = (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
      {weekDays.map((date) => {
        const key = toKey(date)
        const list = byDay.get(key) ?? []
        const isToday = key === todayKey

        return (
          <section key={key} className="flex min-w-0 flex-col rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
            <button
              type="button"
              onClick={() => openDay(date)}
              className={cn(
                "flex items-center justify-between rounded-t-xl border-b border-[#c7ad78]/30 px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9b552d]",
                isToday ? "bg-[#370a06] text-[#f2d69b]" : "bg-[#f7f2e8] text-[#370a06] hover:bg-[#c7ad78]/20"
              )}
              aria-label={`Open ${formatLongDate(key)}`}
            >
              <span className="text-sm font-semibold">
                {WEEKDAYS[date.getDay()]} {date.getDate()}
              </span>
              <span className="text-xs opacity-80">{list.length || ""}</span>
            </button>

            <div className="flex-1 space-y-2 p-2">
              {list.length === 0 ? (
                <p className="px-1 py-3 text-xs text-[#9b8068]">No reservations</p>
              ) : (
                list.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActive(r)}
                    className={cn(
                      "block w-full rounded-lg px-2.5 py-2 text-left transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]",
                      statusStyles[r.status].chip
                    )}
                  >
                    <span className="block text-xs font-semibold tabular-nums">{formatTime(r.time)}</span>
                    <span className="block truncate text-sm font-medium">{r.name}</span>
                    <span className="block text-xs opacity-80">{r.guests} guests</span>
                  </button>
                ))
              )}
            </div>
          </section>
        )
      })}
    </div>
  )

  const dayList = byDay.get(selectedKey) ?? []
  const dayView = (
    <section className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
      {dayList.length === 0 ? (
        <EmptyState title="Nothing booked for this day">
          <Button onClick={() => openNew(selectedKey)} className={primaryBtn}>
            <CalendarPlus className="mr-2 h-4 w-4" />
            New reservation
          </Button>
        </EmptyState>
      ) : (
        <>
          <p className="border-b border-[#c7ad78]/30 px-5 py-3 text-sm text-[#7a6350]">
            {dayList.length} {dayList.length === 1 ? "reservation" : "reservations"} ·{" "}
            {dayList.filter((r) => r.status !== "cancelled").reduce((n, r) => n + (r.guests || 0), 0)} guests expected
          </p>
          <div className="divide-y divide-[#c7ad78]/25 px-4">
            {dayList.map((r) => (
              <ReservationRow key={r.id} r={r} onOpen={setActive} detailed />
            ))}
          </div>
        </>
      )}
    </section>
  )

  const listItems = useMemo(
    () =>
      visible
        .filter((r) => statusFilter === "all" || r.status === statusFilter)
        .sort((a, b) => (a.date.substring(0, 10) + (a.time || "")).localeCompare(b.date.substring(0, 10) + (b.time || ""))),
    [visible, statusFilter]
  )

  const listGroups = useMemo(() => {
    const groups: { key: string; items: Reservation[] }[] = []
    for (const r of listItems) {
      const key = r.date.substring(0, 10)
      const last = groups[groups.length - 1]
      if (last && last.key === key) last.items.push(r)
      else groups.push({ key, items: [r] })
    }
    return groups
  }, [listItems])

  const listView = (
    <section className="rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
      <div className="flex flex-wrap gap-2 border-b border-[#c7ad78]/30 px-4 py-3">
        {(["all", "pending", "confirmed", "cancelled"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={statusFilter === s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]",
              statusFilter === s
                ? "border-[#370a06] bg-[#370a06] text-[#f2d69b]"
                : "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {listGroups.length === 0 ? (
        <EmptyState title={statusFilter === "all" ? "No reservations this month" : `No ${statusFilter} reservations this month`}>
          <Button onClick={() => openNew(selectedKey)} className={primaryBtn}>
            <CalendarPlus className="mr-2 h-4 w-4" />
            New reservation
          </Button>
        </EmptyState>
      ) : (
        listGroups.map((g) => (
          <div key={g.key}>
            <h3 className="sticky top-16 z-10 border-b border-[#c7ad78]/25 bg-[#f7f2e8] px-5 py-2 text-sm font-semibold text-[#370a06]">
              {formatLongDate(g.key)}
              {g.key === todayKey && <span className="ml-2 text-xs font-medium text-[#9b552d]">Today</span>}
            </h3>
            <div className="divide-y divide-[#c7ad78]/25 px-4">
              {g.items.map((r) => (
                <ReservationRow key={r.id} r={r} onOpen={setActive} detailed />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  )

  /* ---------- render ---------- */

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* TOOLBAR */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-semibold text-[#370a06] sm:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-[#7a6350]">
            {loading
              ? "Loading reservations…"
              : `${visible.length} ${visible.length === 1 ? "reservation" : "reservations"} ${view === "day" ? "today" : view === "week" ? "this week" : "this month"}${
                  pendingCount > 0 ? `, ${pendingCount} awaiting confirmation` : ""
                }`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* view switcher */}
          <div role="group" aria-label="Calendar view" className="inline-flex rounded-lg border border-[#c7ad78]/50 bg-[#fffdf8] p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                onClick={() => changeView(v.id)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]",
                  view === v.id ? "bg-[#370a06] text-[#f2d69b]" : "text-[#370a06] hover:bg-[#c7ad78]/15"
                )}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label={prevLabel} className={outlineBtn}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label={nextLabel} className={outlineBtn}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => setCursor(new Date())} className={outlineBtn}>
              Today
            </Button>
          </div>

          <Button onClick={() => openNew()} disabled={loading} className={cn("ml-auto lg:ml-0", primaryBtn)}>
            <CalendarPlus className="mr-2 h-4 w-4" />
            New reservation
          </Button>
        </div>
      </div>

      {/* LOAD ERROR */}
      {loadError && !loading && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-[#9b552d]/40 bg-[#9b552d]/10 px-4 py-3 text-sm text-[#54170f] sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong className="font-semibold">Couldn’t load reservations.</strong> {loadError}
            </span>
          </span>
          <Button size="sm" variant="outline" onClick={() => fetchReservations(true)} className={outlineBtn}>
            Try again
          </Button>
        </div>
      )}

      {/* CONTENT */}
      {loading ? (
        <ContentSkeleton view={view} />
      ) : view === "month" ? (
        monthView
      ) : view === "week" ? (
        weekView
      ) : view === "day" ? (
        dayView
      ) : (
        listView
      )}

      {/* DETAILS */}
      <Dialog open={!!active} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-xl text-[#370a06]">{active.name}</DialogTitle>
                <DialogDescription>
                  {formatLongDate(active.date.substring(0, 10))} at {formatTime(active.time)}
                </DialogDescription>
              </DialogHeader>

              <dl className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Guests">{active.guests}</Field>
                  <Field label="Phone">{active.phone || "—"}</Field>
                </div>
                <Field label="Email">{active.email || "—"}</Field>
                {active.special_requests && <Field label="Special requests">{active.special_requests}</Field>}

                <div>
                  <dt className="mb-1.5 text-xs font-medium text-[#7a6350]">Status</dt>
                  <dd>
                    <Select value={active.status} onValueChange={(v: ReservationStatus) => handleStatusChange(active, v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="confirmed">Confirmed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </dd>
                </div>

                <div className="space-y-3 rounded-lg border border-[#c7ad78]/30 bg-[#f7f2e8] p-3">
                  <Field label="Reservation fee">{active.reservation_fee_paid ? "Paid" : "Unpaid"}</Field>
                  {active.payment_method && <Field label="Method">{active.payment_method}</Field>}
                  {active.payment_reference && <Field label="Reference">{active.payment_reference}</Field>}
                  {active.payment_screenshot && (
                    <Field label="Proof of payment">
                      <a
                        href={`/${active.payment_screenshot}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#9b552d] underline underline-offset-2"
                      >
                        View screenshot
                      </a>
                    </Field>
                  )}
                </div>
              </dl>

              <Button
                variant="destructive"
                className="w-full"
                onClick={() => {
                  setToDelete(active)
                  setActive(null)
                }}
              >
                Delete reservation
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <Dialog open={!!toDelete} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-[#370a06]">Delete this reservation?</DialogTitle>
            <DialogDescription>
              {toDelete && `${toDelete.name}’s booking on ${formatLongDate(toDelete.date.substring(0, 10))} will be removed. This can’t be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setToDelete(null)} disabled={deleting} className={outlineBtn}>
              Keep reservation
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CREATE */}
      <Dialog open={isAdding} onOpenChange={(open) => !saving && setIsAdding(open)}>
        <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-[#370a06]">New reservation</DialogTitle>
            <DialogDescription>Add a booking taken by phone or in person.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <FormField label="Name" error={formErrors.name}>
              <Input
                value={formData.name}
                aria-invalid={!!formErrors.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Email" error={formErrors.email}>
                <Input
                  type="email"
                  value={formData.email}
                  aria-invalid={!!formErrors.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </FormField>
              <FormField label="Phone">
                <Input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Date" error={formErrors.date}>
                <Input
                  type="date"
                  value={formData.date}
                  aria-invalid={!!formErrors.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </FormField>
              <FormField label="Time" error={formErrors.time}>
                <Input
                  type="time"
                  value={formData.time}
                  aria-invalid={!!formErrors.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Guests" error={formErrors.guests}>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={formData.guests || ""}
                  aria-invalid={!!formErrors.guests}
                  onChange={(e) => setFormData({ ...formData, guests: parseInt(e.target.value, 10) || 0 })}
                />
              </FormField>
              <FormField label="Status">
                <Select value={formData.status} onValueChange={(v: ReservationStatus) => setFormData({ ...formData, status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            <FormField label="Special requests (optional)">
              <Textarea
                rows={3}
                value={formData.special_requests}
                onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
              />
            </FormField>

            <Button onClick={handleCreate} disabled={saving} className={cn("w-full", primaryBtn)}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : "Create reservation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </div>
  )
}