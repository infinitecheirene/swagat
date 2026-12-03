"use client"

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { AlertCircle, CalendarPlus, ChevronLeft, ChevronRight, GlassWater, Loader2, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

type ReservationStatus = "pending" | "confirmed" | "completed" | "cancelled"
type ViewMode = "month" | "week" | "day" | "list"

interface Reservation {
  id: number
  name: string
  email: string
  phone: string
  date: string
  time: string
  guests: number
  special_requests?: string | null
  allergens?: string | null
  occasion?: string | null
  status: ReservationStatus
  created_at: string
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "",
  guests: 2,
  special_requests: "",
  allergens: "",
  occasion: "",
  status: "pending" as ReservationStatus,
}

function toEditForm(reservation: Reservation): EditForm {
  return {
    name: reservation.name,
    email: reservation.email,
    phone: reservation.phone,
    date: reservation.date.substring(0, 10),
    time: reservation.time.substring(0, 5),
    guests: reservation.guests,
    special_requests: reservation.special_requests ?? "",
    allergens: reservation.allergens ?? "",
    occasion: reservation.occasion ?? "",
  }
}

type FormErrors = Partial<Record<"name" | "email" | "phone" | "date" | "time" | "guests", string>>
type EditForm = {
  name: string
  email: string
  phone: string
  date: string
  time: string
  guests: number
  special_requests: string
  allergens: string
  occasion: string
}

/* Restaurant hours: open daily 11 AM to 11 PM, last table request at 10 PM. Happy hour 3 PM to 7 PM. */
const OPEN_MIN = 11 * 60
const LAST_SEATING_MIN = 22 * 60
const SLOT_STEP = 30
const HAPPY_START_MIN = 15 * 60
const HAPPY_END_MIN = 19 * 60

const SLOTS: string[] = (() => {
  const list: string[] = []
  for (let m = OPEN_MIN; m <= LAST_SEATING_MIN; m += SLOT_STEP) {
    list.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`)
  }
  return list
})()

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
  completed: { label: "Completed", chip: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-600" },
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

function isHappyHour(time?: string) {
  if (!time) return false
  const [h, m = "0"] = time.split(":")
  const mins = parseInt(h, 10) * 60 + parseInt(m, 10)
  return !Number.isNaN(mins) && mins >= HAPPY_START_MIN && mins < HAPPY_END_MIN
}

function buildMonthCells(month: Date) {
  const lead = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells: (Date | null)[] = Array(lead).fill(null)
  for (let day = 1; day <= total; day++) cells.push(new Date(month.getFullYear(), month.getMonth(), day))
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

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

  let body: unknown = null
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
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `Request failed (${res.status})`
    throw new ApiError(message, res.status)
  }
  return body
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function notifyReservationChange(response: unknown, successMessage: string) {
  if (isRecord(response) && response.notifications_queued === false) {
    toast.warning("Reservation saved, but email notifications could not be queued. Check the mail and queue configuration.")
    return
  }

  toast.success(successMessage, {
    description: "Email notifications queued for the customer and admin.",
  })
}

function isReservation(value: unknown): value is Reservation {
  if (!isRecord(value)) return false
  return (
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    typeof value.phone === "string" &&
    typeof value.date === "string" &&
    typeof value.time === "string" &&
    typeof value.guests === "number" &&
    typeof value.status === "string" &&
    ["pending", "confirmed", "completed", "cancelled"].includes(value.status) &&
    typeof value.created_at === "string"
  )
}

function StatusPill({ status }: { status: ReservationStatus }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium", statusStyles[status].chip)}>
      {statusStyles[status].label}
    </span>
  )
}

function HappyHourBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#c7ad78]/30 px-2 py-0.5 text-xs font-medium text-[#5c3d0e]">
      <GlassWater className="h-3 w-3" aria-hidden="true" />
      Happy hour
    </span>
  )
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs font-medium text-[#7a6350]">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-[#370a06]">{children}</dd>
    </div>
  )
}

function FormField({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block min-w-0 space-y-1.5", className)}>
      <span className="text-sm font-medium text-[#370a06]">{label}</span>
      {children}
      {error ? (
        <span className="block text-xs text-[#9b2c1f]">{error}</span>
      ) : (
        hint && <span className="block text-xs text-[#7a6350]">{hint}</span>
      )}
    </label>
  )
}

/** A titled block inside a modal body. */
function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="border-t border-[#c7ad78]/25 py-5 first:border-t-0 first:pt-0 last:pb-0">
      <h3 className="font-serif text-base font-semibold text-[#370a06]">{title}</h3>
      {description && <p className="mt-0.5 text-xs text-[#7a6350]">{description}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

function StatusSelect({ value, onChange }: { value: ReservationStatus; onChange: (v: ReservationStatus) => void }) {
  return (
    <Select value={value} onValueChange={(v: ReservationStatus) => onChange(v)}>
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="bg-[#fffdf8] text-gray-700">
        <SelectItem value="pending">Pending</SelectItem>
        <SelectItem value="confirmed">Confirmed</SelectItem>
        <SelectItem value="completed">Completed</SelectItem>
        <SelectItem value="cancelled">Cancelled</SelectItem>
      </SelectContent>
    </Select>
  )
}

const modalShell = "flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-xl flex-col gap-0 overflow-hidden p-0"
const modalHeader = "space-y-1 border-b border-[#c7ad78]/30 bg-[#f7f2e8] px-5 py-4 pr-12 text-left sm:px-6"
const modalBody = "bg-[#fffdf8] text-gray-700 flex-1 overflow-y-auto px-5 py-5 sm:px-6"
const modalFooter = "flex flex-col-reverse gap-2 border-t border-[#c7ad78]/30 bg-[#fffdf8] px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6"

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
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [view, setView] = useState<ViewMode>("month")
  const [cursor, setCursor] = useState(() => new Date())
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "all">("all")

  const [active, setActive] = useState<Reservation | null>(null)
  const [activeMode, setActiveMode] = useState<"view" | "edit">("view")
  const [editForm, setEditForm] = useState<EditForm | null>(null)
  const [editErrors, setEditErrors] = useState<FormErrors>({})
  const [savingEdit, setSavingEdit] = useState(false)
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
        const list = Array.isArray(body)
          ? body
          : isRecord(body) && Array.isArray(body.data)
            ? body.data
            : null
        if (!list || !list.every(isReservation)) {
          throw new ApiError("The service returned invalid reservation data.")
        }
        setReservations(list)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not load reservations"
        setLoadError(message)
        if (!showSkeleton) toast.error(message)
      } finally {
        setLoading(false)
      }
    },
    [getAuthHeaders]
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

  const openReservation = (reservation: Reservation) => {
    setActive(reservation)
    setActiveMode("view")
    setEditErrors({})
    setEditForm(toEditForm(reservation))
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
    if (!formData.email.trim()) errors.email = "Enter the guest’s email address."
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) errors.email = "Enter a valid email address."
    if (!formData.phone.trim()) errors.phone = "Enter the guest’s phone number."
    if (!formData.date) errors.date = "Choose a date."
    if (!formData.time) errors.time = "Choose a time."
    else if (!SLOTS.includes(formData.time)) errors.time = "Choose a time between 11:00 AM and 10:00 PM."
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
      const response = await request("/api/reservations", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      })
      notifyReservationChange(response, `Reservation created for ${formData.name.trim()}.`)
      setIsAdding(false)
      setCursor(fromKey(formData.date))
      await fetchReservations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The reservation couldn’t be created.")
    } finally {
      setSaving(false)
    }
  }

  function beginEdit() {
    if (!active) return
    setEditForm(toEditForm(active))
    setEditErrors({})
    setActiveMode("edit")
  }

  async function handleSaveReservation() {
    if (!active || !editForm) return

    const errors: FormErrors = {}
    if (editForm.name.trim().length < 2) errors.name = "Enter the guest’s name."
    if (!/^\S+@\S+\.\S+$/.test(editForm.email.trim())) errors.email = "Enter a valid email address."
    if (!editForm.phone.trim()) errors.phone = "Enter the guest’s phone number."
    if (!editForm.date) errors.date = "Choose a date."
    if (!SLOTS.includes(editForm.time)) errors.time = "Choose a time between 11:00 AM and 10:00 PM."
    if (!Number.isInteger(editForm.guests) || editForm.guests < 1 || editForm.guests > 20) {
      errors.guests = "Enter 1 to 20 guests."
    }

    setEditErrors(errors)
    if (Object.keys(errors).length > 0) {
      toast.error("Fix the highlighted fields and try again.")
      return
    }

    setSavingEdit(true)
    try {
      const response = await request(`/api/reservations/${active.id}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...editForm,
          name: editForm.name.trim(),
          email: editForm.email.trim(),
          phone: editForm.phone.trim(),
          special_requests: editForm.special_requests.trim() || null,
          allergens: editForm.allergens.trim() || null,
          occasion: editForm.occasion.trim() || null,
        }),
      })

      const updated: Reservation = {
        ...active,
        ...editForm,
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        special_requests: editForm.special_requests.trim() || undefined,
        allergens: editForm.allergens.trim() || null,
        occasion: editForm.occasion.trim() || null,
      }
      setReservations((list) => list.map((item) => (item.id === updated.id ? updated : item)))
      setActive(updated)
      setEditForm(toEditForm(updated))
      setActiveMode("view")
      notifyReservationChange(response, "Reservation updated.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The reservation couldn’t be updated.")
    } finally {
      setSavingEdit(false)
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
      const response = await request(`/api/reservations/${r.id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status }),
      })
      notifyReservationChange(
        response,
        `${r.name}’s reservation is now ${statusStyles[status].label.toLowerCase()}.`,
      )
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
                        openReservation(r)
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
              <ReservationRow key={r.id} r={r} onOpen={openReservation} />
            ))}
          </div>
        ) : (
          <Button variant="outline" onClick={() => openNew(selectedKey)} className={cn("mt-4 w-full", outlineBtn)}>
            Add a reservation for this day
          </Button>
        )}

        <p className="mt-5 border-t border-[#c7ad78]/25 pt-4 text-xs leading-5 text-[#7a6350]">
          Open daily, 11 AM to 11 PM. Happy hour, 3 PM to 7 PM.
        </p>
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
                    onClick={() => openReservation(r)}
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
              <ReservationRow key={r.id} r={r} onOpen={openReservation} detailed />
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
                <ReservationRow key={r.id} r={r} onOpen={openReservation} detailed />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  )

  /* ---------- render ---------- */

  const hasRequestDetails =
    !!active && !!(active.special_requests || active.allergens || active.occasion)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* TOOLBAR */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-semibold text-[#370a06] sm:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-[#7a6350]">
            {loading
              ? "Loading reservations…"
              : `${visible.length} ${visible.length === 1 ? "reservation" : "reservations"} ${view === "day" ? "on this day" : view === "week" ? "this week" : "this month"}${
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

      <Dialog
        open={!!active}
        onOpenChange={(open) => {
          if (!open && !savingEdit) {
            setActive(null)
            setActiveMode("view")
            setEditForm(null)
          }
        }}
      >
        <DialogContent className={modalShell}>
          {active && (
            <>
              <DialogHeader className={modalHeader}>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="font-serif text-xl text-[#370a06]">
                    {activeMode === "edit" ? `Edit ${active.name}` : active.name}
                  </DialogTitle>
                  <StatusPill status={active.status} />
                </div>
                <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#7a6350]">
                  {activeMode === "edit" ? (
                    "Update the guest and table reservation details."
                  ) : (
                    <>
                      <span>
                        {formatLongDate(active.date.substring(0, 10))} at {formatTime(active.time)}
                      </span>
                      {isHappyHour(active.time) && <HappyHourBadge />}
                    </>
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className={modalBody}>
                {activeMode === "view" ? (
                  <>
                    <Section title="Guest">
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                        <Field label="Party size">
                          {active.guests} {active.guests === 1 ? "guest" : "guests"}
                        </Field>
                        <Field label="Phone">{active.phone || "—"}</Field>
                        <Field label="Email" className="col-span-2">
                          {active.email || "—"}
                        </Field>
                      </dl>
                    </Section>

                    {hasRequestDetails && (
                      <Section title="Request">
                        <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                          {active.occasion && <Field label="Occasion">{active.occasion}</Field>}
                          {active.allergens && <Field label="Allergens">{active.allergens}</Field>}
                          {active.special_requests && (
                            <Field label="Seating or service" className="sm:col-span-2">
                              {active.special_requests}
                            </Field>
                          )}
                        </dl>
                      </Section>
                    )}

                    <Section title="Status" description="Changes save right away.">
                      <StatusSelect value={active.status} onChange={(value) => handleStatusChange(active, value)} />
                    </Section>
                  </>
                ) : editForm ? (
                  <>
                    <Section title="Guest">
                      <div className="space-y-4">
                        <FormField label="Full name" error={editErrors.name}>
                          <Input
                            value={editForm.name}
                            aria-invalid={!!editErrors.name}
                            onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                          />
                        </FormField>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <FormField label="Email" error={editErrors.email}>
                            <Input
                              type="email"
                              value={editForm.email}
                              aria-invalid={!!editErrors.email}
                              onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                            />
                          </FormField>
                          <FormField label="Phone" error={editErrors.phone}>
                            <Input
                              type="tel"
                              value={editForm.phone}
                              aria-invalid={!!editErrors.phone}
                              onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
                            />
                          </FormField>
                        </div>
                      </div>
                    </Section>

                    <Section title="Table reservation">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label="Date" error={editErrors.date}>
                          <Input
                            type="date"
                            value={editForm.date}
                            aria-invalid={!!editErrors.date}
                            onChange={(event) => setEditForm({ ...editForm, date: event.target.value })}
                          />
                        </FormField>
                        <FormField label="Time" error={editErrors.time}>
                          <Select value={editForm.time} onValueChange={(time) => setEditForm({ ...editForm, time })}>
                            <SelectTrigger aria-invalid={!!editErrors.time}>
                              <SelectValue placeholder="Choose a time" />
                            </SelectTrigger>
                            <SelectContent className="max-h-64">
                              {SLOTS.map((slot) => (
                                <SelectItem key={slot} value={slot}>
                                  {formatTime(slot)}
                                  {isHappyHour(slot) ? " · Happy hour" : ""}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormField>
                        <FormField label="Guests" error={editErrors.guests}>
                          <Input
                            type="number"
                            min={1}
                            max={20}
                            value={editForm.guests}
                            aria-invalid={!!editErrors.guests}
                            onChange={(event) => setEditForm({ ...editForm, guests: Number(event.target.value) })}
                          />
                        </FormField>
                      </div>
                    </Section>

                    <Section title="Request details">
                      <div className="space-y-4">
                        <FormField label="Occasion">
                          <Input value={editForm.occasion} onChange={(event) => setEditForm({ ...editForm, occasion: event.target.value })} />
                        </FormField>
                        <FormField label="Allergens or dietary needs">
                          <Input value={editForm.allergens} onChange={(event) => setEditForm({ ...editForm, allergens: event.target.value })} />
                        </FormField>
                        <FormField label="Seating or service requests">
                          <Textarea
                            rows={2}
                            value={editForm.special_requests}
                            onChange={(event) => setEditForm({ ...editForm, special_requests: event.target.value })}
                          />
                        </FormField>
                      </div>
                    </Section>
                  </>
                ) : null}
              </div>

              <div className={cn(modalFooter, activeMode === "view" && "sm:justify-between")}>
                {activeMode === "view" ? (
                  <>
                    <Button
                      variant="outline"
                      className="border-[#9b2c1f]/40 text-[#9b2c1f] hover:bg-[#9b2c1f]/10 hover:text-[#9b2c1f]"
                      onClick={() => {
                        setToDelete(active)
                        setActive(null)
                      }}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Button>
                    <Button onClick={beginEdit} className={primaryBtn}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit reservation
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setActiveMode("view")} disabled={savingEdit} className={outlineBtn}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveReservation} disabled={savingEdit} className={primaryBtn}>
                      {savingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {savingEdit ? "Saving…" : "Save changes"}
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <Dialog open={!!toDelete} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm gap-0 overflow-hidden p-0">
          <div className="px-5 pb-5 pt-6 sm:px-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#9b2c1f]/10 text-[#9b2c1f]">
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <DialogHeader className="mt-4 space-y-1.5 text-left">
              <DialogTitle className="font-serif text-xl text-[#370a06]">Delete this reservation?</DialogTitle>
              <DialogDescription className="text-sm leading-6 text-[#7a6350]">
                {toDelete &&
                  `${toDelete.name}’s booking on ${formatLongDate(toDelete.date.substring(0, 10))} will be removed. This can’t be undone.`}
              </DialogDescription>
            </DialogHeader>
          </div>
          <DialogFooter className={cn(modalFooter, "gap-2 space-x-0")}>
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

      {/* CREATE MODAL */}
      <Dialog open={isAdding} onOpenChange={(open) => !saving && setIsAdding(open)}>
        <DialogContent className={modalShell}>
          <DialogHeader className={modalHeader}>
            <DialogTitle className="font-serif text-xl text-[#370a06]">New reservation</DialogTitle>
            <DialogDescription className="text-sm text-[#7a6350]">
              Add a booking taken by phone or in person. We’re open daily, 11 AM to 11 PM.
            </DialogDescription>
          </DialogHeader>

          <div className={modalBody}>
            <Section title="Guest">
              <div className="space-y-4">
                <FormField label="Full name" error={formErrors.name}>
                  <Input
                    value={formData.name}
                    autoComplete="off"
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
                  <FormField label="Phone" error={formErrors.phone}>
                    <Input
                      type="tel"
                      value={formData.phone}
                      aria-invalid={!!formErrors.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </FormField>
                </div>
              </div>
            </Section>

            <Section title="Booking">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Date" error={formErrors.date}>
                  <Input
                    type="date"
                    value={formData.date}
                    aria-invalid={!!formErrors.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </FormField>
                <FormField
                  label="Time"
                  error={formErrors.time}
                  hint={isHappyHour(formData.time) ? "This is during happy hour." : "Last table request is 10 PM."}
                >
                  <Select value={formData.time} onValueChange={(value) => setFormData({ ...formData, time: value })}>
                    <SelectTrigger aria-invalid={!!formErrors.time}>
                      <SelectValue placeholder="Choose a time" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#fffdf8] text-gray-700 max-h-64">
                      {SLOTS.map((slot) => (
                        <SelectItem key={slot} value={slot}>
                          {formatTime(slot)}
                          {isHappyHour(slot) ? "  ·  Happy hour" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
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
                  <StatusSelect value={formData.status} onChange={(v) => setFormData({ ...formData, status: v })} />
                </FormField>
              </div>
            </Section>

            <Section title="Details" description="All optional.">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Occasion">
                    <Input value={formData.occasion} onChange={(e) => setFormData({ ...formData, occasion: e.target.value })} />
                  </FormField>
                  <FormField label="Allergens or dietary needs">
                    <Input value={formData.allergens} onChange={(e) => setFormData({ ...formData, allergens: e.target.value })} />
                  </FormField>
                </div>
                <FormField label="Seating or service requests">
                  <Textarea
                    rows={2}
                    value={formData.special_requests}
                    onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
                  />
                </FormField>
              </div>
            </Section>

          </div>

          <div className={modalFooter}>
            <Button variant="outline" onClick={() => setIsAdding(false)} disabled={saving} className={outlineBtn}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saving} className={primaryBtn}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {saving ? "Saving…" : "Create reservation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
} 