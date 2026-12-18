"use client"

import { useState, useEffect, useMemo, type ReactNode } from "react"
import Link from "next/link"
import { Check, CheckCircle, ChevronLeft, ChevronRight, Clock, GlassWater, Minus, Plus } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { fetchApi } from "@/lib/api"
import { ApiError, getUserFriendlyErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"

type ReservationFormData = {
  name: string
  email: string
  phone: string
  date: string
  time: string
  guests: string
  special_requests: string
  allergens: string
  occasion: string
  occasion_specification: string
}

type ReservationUser = {
  name?: string
  email?: string
  phone?: string
}

const initialFormData: ReservationFormData = {
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "",
  guests: "2",
  special_requests: "",
  allergens: "",
  occasion: "",
  occasion_specification: "",
}

const MAX_PER_DAY = 2
const ADMIN_PHONE = "+639670849492"
const ADMIN_EMAIL = "swagatinrada@gmail.com"

/* Restaurant hours (minutes from midnight) */
const OPEN_MIN = 11 * 60 // 11:00 AM
const CLOSE_MIN = 23 * 60 // 11:00 PM
const LAST_SEATING_MIN = 22 * 60 // last table request, one hour before closing
const SLOT_STEP = 30
const HAPPY_START_MIN = 15 * 60 // 3:00 PM
const HAPPY_END_MIN = 19 * 60 // 7:00 PM

const OCCASION_SUGGESTIONS = ["Birthday", "Anniversary", "Business dinner", "Family gathering", "Date night", "Other"]

const steps = [
  { label: "Reservation", title: "Reservation and guest details", desc: "Choose when you’re visiting and share your contact details." },
  { label: "Occasion", title: "Occasion details", desc: "Tell us about your occasion, notes, or dietary needs." },
  { label: "Review", title: "Review your reservation", desc: "Check everything before you send the request." },
]

// "2026-12-05" must stay Dec 5 in every timezone, so build a local date instead of using new Date(string).
function parseLocalDate(value: string) {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, m - 1, d)
}

function toMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

function formatTime(value: string) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  if (!match) return value
  const hours = Number(match[1])
  return `${hours % 12 || 12}:${match[2]} ${hours >= 12 ? "PM" : "AM"}`
}

function isHappyHour(value: string) {
  const mins = toMinutes(value)
  return mins !== null && mins >= HAPPY_START_MIN && mins < HAPPY_END_MIN
}

function formatDateLong(value: string) {
  return parseLocalDate(value).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

const SLOTS: string[] = (() => {
  const list: string[] = []
  for (let m = OPEN_MIN; m <= LAST_SEATING_MIN; m += SLOT_STEP) {
    list.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`)
  }
  return list
})()

// Slots grouped by part of the day, so 23 times read as three short rows instead of one wall.
const SLOT_GROUPS = [
  { label: "Lunch", note: "", slots: SLOTS.filter((s) => (toMinutes(s) ?? 0) < HAPPY_START_MIN) },
  { label: "Happy hour", note: "3 PM to 7 PM", slots: SLOTS.filter(isHappyHour) },
  { label: "Dinner", note: "", slots: SLOTS.filter((s) => (toMinutes(s) ?? 0) >= HAPPY_END_MIN) },
]

/* Palette: maroon #240a08, raised #331412, cream #F4E6D0, saffron #E8A33D, amber-on-cream #8a4f0c */
const inputCls =
  "w-full rounded-lg border border-[#240a08]/25 bg-white/60 px-4 py-3 text-base text-[#240a08] placeholder:text-[#240a08]/40 transition-colors focus:border-[#8a4f0c] focus:outline-none focus:ring-2 focus:ring-[#E8A33D]/50 aria-[invalid=true]:border-red-800"
const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#240a08] px-7 text-sm font-semibold text-[#F4E6D0] transition-colors hover:bg-[#5a1a14] disabled:cursor-not-allowed disabled:bg-[#240a08]/10 disabled:text-[#240a08]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]"
const quietBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#240a08]/30 px-7 text-sm font-semibold text-[#240a08]/85 transition-colors hover:bg-[#240a08]/5 hover:text-[#240a08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]"
const counterBtn =
  "flex h-9 w-9 items-center justify-center rounded-full border border-[#240a08]/25 text-[#240a08] transition-colors hover:bg-[#240a08] hover:text-[#F4E6D0] disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#240a08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]"

function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  optional?: boolean
  hint?: ReactNode
  error?: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium text-[#240a08]">
        {label}
        {optional && <span className="text-xs font-normal text-[#240a08]/55">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-800">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-[#240a08]/65">{hint}</p>
      )}
    </div>
  )
}

function ReservationLimitContact() {
  return (
    <p className="mt-2 text-xs leading-5 text-[#240a08]/75">
      Need more reservations for this date?{" "}
      <a className="font-medium text-[#8a4f0c] underline underline-offset-2" href={`tel:${ADMIN_PHONE}`}>
        Call the admin team
      </a>
      {" or "}
      <a
        className="font-medium text-[#8a4f0c] underline underline-offset-2"
        href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent("Reservation request above the daily limit")}`}
      >
        email us
      </a>
      .
    </p>
  )
}

function ReviewGroup({
  title,
  onEdit,
  rows,
}: {
  title: string
  onEdit: () => void
  rows: { label: string; value: ReactNode }[]
}) {
  return (
    <section className="border-t border-[#240a08]/15 py-6 first:border-t-0 first:pt-0">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-xl font-medium text-[#240a08]">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="rounded text-sm font-medium text-[#8a4f0c] underline underline-offset-2 hover:text-[#240a08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]"
        >
          Edit
        </button>
      </div>
      <dl className="space-y-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[11rem_1fr]">
            <dt className="text-[#240a08]/60">{row.label}</dt>
            <dd className="break-words font-medium text-[#240a08]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Stepper({ step, onJump }: { step: number; onJump: (n: number) => void }) {
  return (
    <nav aria-label="Reservation progress">
      <ol className="flex items-center">
        {steps.map((s, i) => {
          const n = i + 1
          const done = n < step
          const active = n === step
          return (
            <li key={s.label} className={cn("flex items-center", i < steps.length - 1 && "flex-1")}>
              <button
                type="button"
                onClick={() => done && onJump(n)}
                disabled={!done}
                aria-current={active ? "step" : undefined}
                aria-label={`${s.label}${done ? " (completed, go back)" : active ? " (current step)" : ""}`}
                className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8a4f0c] disabled:cursor-default"
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors",
                    done && "border-[#240a08] bg-[#240a08] text-[#F4E6D0] group-hover:bg-[#5a1a14]",
                    active && "border-2 border-[#240a08] text-[#240a08]",
                    !done && !active && "border-[#240a08]/25 text-[#240a08]/45",
                  )}
                >
                  {done ? <Check className="h-4 w-4" aria-hidden="true" /> : n}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "hidden text-sm sm:block",
                    active ? "font-semibold text-[#240a08]" : "text-[#240a08]/55",
                  )}
                >
                  {s.label}
                </span>
              </button>
              {i < steps.length - 1 && (
                <span className={cn("mx-3 h-px flex-1", done ? "bg-[#240a08]" : "bg-[#240a08]/20")} aria-hidden="true" />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* The summary is an arch, echoing the hero on the About page. It fills in as the guest chooses. */
function InfoPanel({ summary }: { summary: { date: string; time: string; guests: string } }) {
  const date = summary.date ? parseLocalDate(summary.date) : null
  const guestCount = Number.parseInt(summary.guests, 10)

  return (
    <aside className="mx-auto w-full max-w-sm space-y-10 lg:sticky lg:top-28 lg:max-w-none">
      <div
        aria-live="polite"
        className="rounded-t-[999px] border border-[#E8A33D]/50 bg-[#331412] px-6 pb-9 pt-24 text-center"
      >
        <h2 className="text-sm font-medium text-[#E8A33D]">Your table</h2>

        {date ? (
          <>
            <p className="mt-2 font-display text-[5.5rem] font-medium leading-none">{date.getDate()}</p>
            <p className="mt-3 font-display text-2xl">
              {date.toLocaleDateString("en-US", { month: "long" })}
            </p>
            <p className="text-[#F4E6D0]/65">{date.toLocaleDateString("en-US", { weekday: "long" })}</p>
          </>
        ) : (
          <p className="mx-auto mt-4 max-w-[14rem] font-display text-2xl leading-snug">
            Choose a date to see your table here.
          </p>
        )}

        <div className="mx-auto mt-6 flex max-w-[14rem] flex-col gap-1 border-t border-[#F4E6D0]/20 pt-5 text-[#F4E6D0]/85">
          <p>{summary.time ? formatTime(summary.time) : "Time not chosen yet"}</p>
          <p>
            {guestCount} {guestCount === 1 ? "guest" : "guests"}
          </p>
        </div>

        {summary.time && isHappyHour(summary.time) && (
          <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#E8A33D]/15 px-3 py-1 text-xs font-medium text-[#F2B658]">
            <GlassWater className="h-3.5 w-3.5" aria-hidden="true" />
            During happy hour
          </p>
        )}
      </div>

      <div>
        <h2 className="font-display text-2xl font-medium">Opening hours</h2>
        <dl className="mt-4 border-b border-[#F4E6D0]/15 text-sm">
          <div className="flex gap-3 border-t border-[#F4E6D0]/15 py-4">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E8A33D]" aria-hidden="true" />
            <div>
              <dt className="font-medium">Open daily</dt>
              <dd className="text-[#F4E6D0]/65">11:00 AM to 11:00 PM</dd>
            </div>
          </div>
          <div className="flex gap-3 border-t border-[#F4E6D0]/15 py-4">
            <GlassWater className="mt-0.5 h-4 w-4 shrink-0 text-[#E8A33D]" aria-hidden="true" />
            <div>
              <dt className="font-medium">Happy hour</dt>
              <dd className="text-[#F4E6D0]/65">3:00 PM to 7:00 PM</dd>
            </div>
          </div>
        </dl>
        <p className="mt-4 text-xs leading-5 text-[#F4E6D0]/55">Tables can be requested until 10:00 PM.</p>
      </div>
    </aside>
  )
}

/* ============================== page ============================== */

export default function ReservationsPage() {
  const [step, setStep] = useState(1)
  const [user, setUser] = useState<ReservationUser | null>(null)
  const [formData, setFormData] = useState<ReservationFormData>(initialFormData)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [nameError, setNameError] = useState("")
  const [emailError, setEmailError] = useState("")
  const [phoneError, setPhoneError] = useState("")
  const [occasionError, setOccasionError] = useState("")
  const [dailyBookingsCount, setDailyBookingsCount] = useState(0)
  const [checkingBookings, setCheckingBookings] = useState(false)

  useEffect(() => {
    const userData = localStorage.getItem("user_data")
    const token = localStorage.getItem("auth_token")

    if (!userData || !token) {
      window.location.href = "/login?redirect=/reservations"
      return
    }

    try {
      const parsedUser: unknown = JSON.parse(userData)
      if (!parsedUser || typeof parsedUser !== "object" || Array.isArray(parsedUser)) {
        throw new Error("Stored user data is invalid.")
      }
      const userRecord = parsedUser as Record<string, unknown>
      const currentUser: ReservationUser = {
        name: typeof userRecord.name === "string" ? userRecord.name : "",
        email: typeof userRecord.email === "string" ? userRecord.email : "",
        phone: typeof userRecord.phone === "string" ? userRecord.phone : "",
      }
      setUser(currentUser)
      setFormData((prev) => ({
        ...prev,
        name: currentUser.name || "",
        email: currentUser.email || "",
        phone: currentUser.phone ? currentUser.phone.replace(/\D/g, "").slice(0, 11) : prev.phone,
      }))
    } catch (error) {
      console.error("Error parsing user data:", error)
      window.location.href = "/login?redirect=/reservations"
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const checkDailyBookings = async () => {
      if (!formData.date || !user) {
        setDailyBookingsCount(0)
        setCheckingBookings(false)
        return
      }

      setDailyBookingsCount(0)
      setCheckingBookings(true)
      try {
        const token = localStorage.getItem("auth_token")
        const result = await fetchApi<{ count?: number }>(`/api/reservations/check-daily?date=${formData.date}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (typeof result.count !== "number" || !Number.isInteger(result.count) || result.count < 0) {
          throw new Error("The reservation limit could not be verified.")
        }
        if (!cancelled) setDailyBookingsCount(result.count)
      } catch (error) {
        if (!cancelled) {
          console.error("Error checking reservation availability:", error instanceof Error ? error.name : "Unknown error")
          toast.error(getUserFriendlyErrorMessage(error, "Unable to check availability. The server will verify it when you submit."))
        }
      } finally {
        if (!cancelled) setCheckingBookings(false)
      }
    }

    void checkDailyBookings()
    return () => {
      cancelled = true
    }
  }, [formData.date, user])

  const getMinDate = () => {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
  }

  const isSlotInPast = (slot: string) => {
    if (!formData.date) return false
    return new Date(`${formData.date}T${slot}`) <= new Date()
  }

  const isPastDateTime = () => {
    if (!formData.date || !formData.time) return false
    return isSlotInPast(formData.time)
  }

  const isWithinHours = (time: string) => {
    const mins = toMinutes(time)
    return mins !== null && mins >= OPEN_MIN && mins <= LAST_SEATING_MIN
  }

  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())

  const isDailyLimitReached = () => dailyBookingsCount >= MAX_PER_DAY
  const occasionOtherSelected = formData.occasion === "Other"

  const getFormValidationError = () => {
    if (formData.name.trim().length < 2) return "Enter your full name using at least 2 characters."
    if (formData.name.trim().length > 100) return "Your name must be 100 characters or fewer."
    if (!isValidEmail(formData.email) || formData.email.trim().length > 254) return "Enter a valid email address (254 characters maximum)."
    if (!/^[0-9]{11}$/.test(formData.phone)) return "Enter a valid phone number with exactly 11 digits."
    if (!formData.date || formData.date < getMinDate()) return "Choose a valid reservation date."
    if (!SLOTS.includes(formData.time) || isPastDateTime()) return "Choose an available reservation time."
    const guests = Number(formData.guests)
    if (!Number.isInteger(guests) || guests < 1 || guests > 10) return "Choose between 1 and 10 guests."
    if (occasionOtherSelected && !formData.occasion_specification.trim()) return "Specify the occasion to continue."
    if (formData.occasion_specification.trim().length > 113) return "The occasion specification must be 113 characters or fewer."
    if (formData.special_requests.length > 2000 || formData.allergens.length > 2000) {
      return "Notes and allergen details must be 2,000 characters or fewer."
    }

    return null
  }

  // Every slot on the chosen day is already in the past (for example, booking for today after closing).
  const noSlotsLeft = useMemo(() => {
    if (!formData.date) return false
    return SLOTS.every((slot) => new Date(`${formData.date}T${slot}`) <= new Date())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.date])

  const handleChange = (e: { target: { name: string; value: string } }) => {
    const { name, value } = e.target

    if (name === "email") {
      setFormData((prev) => ({ ...prev, [name]: value }))
      setEmailError(
        value.trim().length > 254
          ? "Email addresses must be 254 characters or fewer."
          : isValidEmail(value)
            ? ""
            : "Enter a valid email address.",
      )
      return
    }

    if (name === "phone") {
      const digitsOnly = value.replace(/\D/g, "")
      setFormData((prev) => ({ ...prev, [name]: digitsOnly.slice(0, 11) }))
      setPhoneError(digitsOnly.length > 0 && digitsOnly.length !== 11 ? "Enter exactly 11 digits." : "")
      return
    }

    if (name === "name") {
      setFormData((prev) => ({ ...prev, [name]: value }))
      setNameError(
        value.trim().length > 0 && value.trim().length < 2
          ? "Enter at least 2 characters."
          : value.length > 100
            ? "Names must be 100 characters or fewer."
            : "",
      )
      return
    }

    if (name === "date") {
      setFormData((prev) => {
        const newData = { ...prev, [name]: value }
        // Clear the chosen time if it's no longer valid for the new date.
        if (prev.time && new Date(`${value}T${prev.time}`) <= new Date()) {
          newData.time = ""
        }
        return newData
      })
      setMessage("")
      setDailyBookingsCount(0)
      return
    }

    if (name === "occasion_specification") {
      setOccasionError(value.trim().length > 113 ? "Keep the occasion under 114 characters." : "")
    }

    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const isStepValid = () => {
    switch (step) {
      case 1: {
        const phoneDigits = formData.phone.replace(/\D/g, "")
        return (
          formData.name.trim().length >= 2 &&
          formData.name.trim().length <= 100 &&
          formData.email.trim() !== "" &&
          formData.email.trim().length <= 254 &&
          isValidEmail(formData.email) &&
          phoneDigits.length === 11 &&
          !phoneError &&
          !emailError &&
          formData.date !== "" &&
          SLOTS.includes(formData.time) &&
          isWithinHours(formData.time) &&
          !isPastDateTime() &&
          !checkingBookings &&
          !isDailyLimitReached()
        )
      }
      case 2:
        return !occasionOtherSelected || (
          formData.occasion_specification.trim() !== "" &&
          formData.occasion_specification.trim().length <= 113 &&
          !occasionError
        )
      case 3:
        return !checkingBookings && !isDailyLimitReached() && !getFormValidationError()
      default:
        return false
    }
  }

  const resetForm = () => {
    setStep(1)
    setFormData({
      ...initialFormData,
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone?.replace(/\D/g, "").slice(0, 11) || "",
    })
    setMessage("")
    setDailyBookingsCount(0)
    setNameError("")
    setEmailError("")
    setPhoneError("")
    setOccasionError("")
  }

  const handleSubmit = async () => {
    const validationError = getFormValidationError()
    if (validationError) {
      setMessage(validationError)
      toast.warning(validationError)
      return
    }
    if (checkingBookings) {
      setMessage("Please wait while we check the reservation limit for this date.")
      return
    }
    if (isDailyLimitReached()) {
      setMessage(`You’ve reached the limit of ${MAX_PER_DAY} reservations for this date.`)
      return
    }

    setLoading(true)
    setMessage("")

    try {
      const token = localStorage.getItem("auth_token")

      if (!token) {
        window.location.href = "/login?redirect=/reservations"
        return
      }

      const requestData = new FormData()
      Object.entries(formData).forEach(([key, value]) => {
        if (key !== "occasion_specification" && key !== "occasion") {
          const normalizedValue =
            key === "name" || key === "email" || key === "phone" ||
            key === "special_requests" || key === "allergens"
              ? value.trim()
              : value
          requestData.append(key, normalizedValue)
        }
      })
      const occasion = occasionOtherSelected
        ? `Other: ${formData.occasion_specification.trim()}`
        : formData.occasion
      if (occasion) requestData.append("occasion", occasion)

      await fetchApi("/api/reservations", {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: requestData,
      }, 25_000)

      toast.success("Reservation request submitted. Check your email for the details.")
      setMessage("success")
    } catch (error) {
      console.error("Reservation submission failed:", error instanceof Error ? error.name : "Unknown error")
      const validationMessages = error instanceof ApiError
        ? Object.values(error.validationErrors).flat()
        : []
      const dailyLimitError = validationMessages.some((validationMessage) =>
        /maximum of 2 reservations/i.test(validationMessage),
      )
      if (dailyLimitError) setDailyBookingsCount(MAX_PER_DAY)
      const errorMessage = dailyLimitError
        ? `You’ve reached the limit of ${MAX_PER_DAY} reservations for this date.`
        : validationMessages[0] ?? getUserFriendlyErrorMessage(error, "Unable to submit your reservation. Please try again.")
      setMessage(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const pageCls = "min-h-screen bg-[#240a08] px-4 pb-20 pt-28 text-[#F4E6D0] sm:pt-32 md:px-10"

  /* ---------- success ---------- */

  if (message === "success") {
    return (
      <div className={cn(pageCls, "flex items-start justify-center sm:items-center")}>
        <div className="w-full max-w-md rounded-t-[999px] bg-[#F4E6D0] px-8 pb-10 pt-24 text-center text-[#240a08] sm:px-10">
          <CheckCircle className="mx-auto h-12 w-12 text-[#8a4f0c]" aria-hidden="true" />
          <h1 className="mt-5 font-display text-3xl font-medium">Request received</h1>
          <p className="mt-3 text-sm leading-6 text-[#240a08]/75">
            Thank you for choosing Swagat. Your table reservation is pending review. We’ll email you once it’s confirmed.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <Link href="/reservation-history" className={primaryBtn}>
              View my reservations
            </Link>
            <button type="button" onClick={resetForm} className={quietBtn}>
              Make another reservation
            </button>
            <Link href="/menu" className="text-sm text-[#240a08]/70 underline-offset-2 hover:text-[#240a08] hover:underline">
              Browse menu
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const current = steps[step - 1]
  const guestsNumber = Number.parseInt(formData.guests, 10)
  const preferences = [
    {
      label: "Occasion",
      value: formData.occasion === "Other"
        ? formData.occasion_specification
          ? `Other: ${formData.occasion_specification}`
          : "Other"
        : formData.occasion,
    },
    { label: "Note and request", value: formData.special_requests },
    { label: "Allergens details", value: formData.allergens },
  ].filter((row) => row.value)

  const setGuests = (next: number) => handleChange({ target: { name: "guests", value: String(next) } })

  return (
    <div className={pageCls}>
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-12 max-w-2xl">
          <h1 className="font-display text-[clamp(3rem,7vw,5.5rem)] font-medium leading-[0.95] tracking-tight">
            Reserve a table
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-[#F4E6D0]/75">
            Tell us about your visit. Our team confirms every reservation by email.
          </p>
        </header>

        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
          {/* Form card */}
          <div className="min-w-0 rounded-2xl bg-[#F4E6D0] text-[#240a08]">
            <div className="border-b border-[#240a08]/15 px-5 py-6 sm:px-9">
              <Stepper step={step} onJump={setStep} />
            </div>

            <div className="px-5 py-8 sm:px-9 sm:py-10">
              <p className="text-sm font-medium text-[#8a4f0c]">
                Step {step} of {steps.length}
              </p>
              <h2 className="mt-1 font-display text-3xl font-medium leading-tight">{current.title}</h2>
              <p className="mt-2 text-[#240a08]/70">{current.desc}</p>

              <div className="mt-9">
                {/* Step 1: when, then who */}
                {step === 1 && (
                  <div className="space-y-10">
                    <section>
                      <h3 className="font-display text-xl font-medium">When are you coming?</h3>
                      <div className="mt-5 space-y-7">
                        <div className="grid gap-6 sm:grid-cols-2">
                          <div role="group" aria-labelledby="guests-label" className="min-w-0">
                            <span id="guests-label" className="mb-1.5 block text-sm font-medium">
                              Number of guests
                            </span>
                            <div className="flex min-h-[50px] items-center justify-between rounded-lg border border-[#240a08]/25 bg-white/60 px-2">
                              <button
                                type="button"
                                aria-label="Remove a guest"
                                disabled={guestsNumber <= 1}
                                onClick={() => setGuests(guestsNumber - 1)}
                                className={counterBtn}
                              >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <output aria-live="polite" className="font-display text-xl">
                                {guestsNumber} {guestsNumber === 1 ? "guest" : "guests"}
                              </output>
                              <button
                                type="button"
                                aria-label="Add a guest"
                                disabled={guestsNumber >= 10}
                                onClick={() => setGuests(guestsNumber + 1)}
                                className={counterBtn}
                              >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <div className="min-w-0">
                            <Field
                              id="reservation-date"
                              label="Reservation date"
                              hint={
                                checkingBookings
                                  ? "Checking availability…"
                                  : formData.date && !isDailyLimitReached()
                                    ? `You can make ${MAX_PER_DAY - dailyBookingsCount} more ${MAX_PER_DAY - dailyBookingsCount === 1 ? "reservation" : "reservations"} on this date.`
                                    : undefined
                              }
                              error={
                                !checkingBookings && formData.date && isDailyLimitReached()
                                  ? `You’ve already made ${MAX_PER_DAY} reservations for this date.`
                                  : undefined
                              }
                            >
                              <input
                                id="reservation-date"
                                type="date"
                                name="date"
                                value={formData.date}
                                onChange={handleChange}
                                min={getMinDate()}
                                required
                                className={cn(inputCls, "[color-scheme:light]")}
                              />
                            </Field>
                            {!checkingBookings && formData.date && isDailyLimitReached() && <ReservationLimitContact />}
                          </div>
                        </div>

                        <fieldset>
                          <legend className="mb-3 text-sm font-medium">Reservation time</legend>

                          {!formData.date ? (
                            <p className="rounded-lg border border-dashed border-[#240a08]/25 px-4 py-6 text-center text-sm text-[#240a08]/60">
                              Pick a date to see available times.
                            </p>
                          ) : noSlotsLeft ? (
                            <p role="alert" className="rounded-lg border border-red-800/30 bg-red-800/10 px-4 py-4 text-sm text-red-900">
                              No more times are available on this date. Please choose another day.
                            </p>
                          ) : (
                            <div className="space-y-5">
                              {SLOT_GROUPS.filter((group) => !group.slots.every(isSlotInPast)).map((group) => (
                                <div key={group.label}>
                                  <p className="mb-2 text-sm text-[#240a08]/70">
                                    <span className="font-medium text-[#240a08]">{group.label}</span>
                                    {group.note && `, ${group.note}`}
                                  </p>
                                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                    {group.slots.map((slot) => {
                                      const disabled = isSlotInPast(slot)
                                      const selected = formData.time === slot
                                      const happy = isHappyHour(slot)
                                      return (
                                        <button
                                          key={slot}
                                          type="button"
                                          disabled={disabled}
                                          aria-pressed={selected}
                                          onClick={() => handleChange({ target: { name: "time", value: slot } })}
                                          className={cn(
                                            "h-11 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]",
                                            selected
                                              ? "border-[#240a08] bg-[#240a08] text-[#F4E6D0]"
                                              : happy
                                                ? "border-[#E8A33D]/70 bg-[#E8A33D]/15 text-[#240a08] hover:border-[#8a4f0c]"
                                                : "border-[#240a08]/20 bg-white/40 text-[#240a08] hover:border-[#240a08]/60",
                                            disabled &&
                                              "cursor-not-allowed border-[#240a08]/10 bg-transparent text-[#240a08]/30 line-through hover:border-[#240a08]/10",
                                          )}
                                        >
                                          {formatTime(slot)}
                                          {happy && !disabled && <span className="sr-only"> (happy hour)</span>}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </fieldset>
                      </div>
                    </section>

                    <section className="border-t border-[#240a08]/15 pt-10">
                      <h3 className="font-display text-xl font-medium">Who should we expect?</h3>
                      <div className="mt-5 grid gap-5 sm:grid-cols-2">
                        <Field id="name" label="Full name" error={nameError}>
                          <input
                            id="name"
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            onBlur={() => {
                              if (formData.name.trim().length < 2) setNameError("Enter at least 2 characters.")
                              else if (formData.name.trim().length > 100) setNameError("Names must be 100 characters or fewer.")
                            }}
                            aria-invalid={!!nameError}
                            aria-describedby={nameError ? "name-error" : undefined}
                            required
                            maxLength={100}
                            autoComplete="name"
                            placeholder="Your name"
                            className={inputCls}
                          />
                        </Field>
                        <Field id="phone" label="Phone number" error={phoneError}>
                          <input
                            id="phone"
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            onBlur={() => {
                              setPhoneError(/^[0-9]{11}$/.test(formData.phone) ? "" : "Enter exactly 11 digits.")
                            }}
                            required
                            maxLength={11}
                            autoComplete="tel"
                            placeholder="09123456789"
                            aria-invalid={!!phoneError}
                            aria-describedby={phoneError ? "phone-error" : undefined}
                            className={inputCls}
                          />
                        </Field>
                        <div className="sm:col-span-2">
                          <Field id="email" label="Email address" error={emailError}>
                            <input
                              id="email"
                              type="email"
                              name="email"
                              value={formData.email}
                              onChange={handleChange}
                              onBlur={() => {
                                setEmailError(
                                  formData.email.trim().length > 254
                                    ? "Email addresses must be 254 characters or fewer."
                                    : isValidEmail(formData.email)
                                      ? ""
                                      : "Enter a valid email address.",
                                )
                              }}
                              required
                              maxLength={254}
                              autoComplete="email"
                              placeholder="you@example.com"
                              aria-invalid={!!emailError}
                              aria-describedby={emailError ? "email-error" : undefined}
                              className={inputCls}
                            />
                          </Field>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                {/* Step 2: occasion details */}
                {step === 2 && (
                  <div className="space-y-6">
                    <fieldset>
                      <legend className="flex w-full items-baseline justify-between gap-3 text-sm font-medium">
                        Occasion
                        <span className="text-xs font-normal text-[#240a08]/55">Optional</span>
                      </legend>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {OCCASION_SUGGESTIONS.map((option) => {
                          const selected = formData.occasion === option
                          return (
                            <button
                              key={option}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                const nextOccasion = selected ? "" : option
                                setFormData((previous) => ({
                                  ...previous,
                                  occasion: nextOccasion,
                                  occasion_specification: nextOccasion === "Other" ? previous.occasion_specification : "",
                                }))
                                setOccasionError("")
                              }}
                              className={cn(
                                "rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]",
                                selected
                                  ? "border-[#240a08] bg-[#240a08] text-[#F4E6D0]"
                                  : "border-[#240a08]/25 text-[#240a08]/80 hover:border-[#240a08]/60 hover:text-[#240a08]",
                              )}
                            >
                              {option}
                            </button>
                          )
                        })}
                      </div>
                    </fieldset>
                    {occasionOtherSelected && (
                      <Field id="occasion-specification" label="Specify your occasion" error={occasionError}>
                        <input
                          id="occasion-specification"
                          name="occasion_specification"
                          value={formData.occasion_specification}
                          onChange={handleChange}
                          onBlur={() => {
                            if (!formData.occasion_specification.trim()) setOccasionError("Specify your occasion.")
                          }}
                          aria-invalid={!!occasionError}
                          aria-describedby={occasionError ? "occasion-specification-error" : undefined}
                          required
                          maxLength={113}
                          placeholder="For example, graduation or retirement"
                          className={inputCls}
                        />
                      </Field>
                    )}
                    <Field id="reservation-allergens" label="Allergens details" optional>
                      <textarea
                        id="reservation-allergens"
                        name="allergens"
                        value={formData.allergens}
                        onChange={handleChange}
                        maxLength={2000}
                        rows={3}
                        placeholder="Allergies or dietary requirements"
                        className={cn(inputCls, "resize-y")}
                      />
                    </Field>
                    <Field id="special-requests" label="Note and request" optional>
                      <textarea
                        id="special-requests"
                        name="special_requests"
                        value={formData.special_requests}
                        onChange={handleChange}
                        maxLength={2000}
                        rows={3}
                        placeholder="Share a note or request for your table reservation"
                        className={cn(inputCls, "resize-y")}
                      />
                    </Field>
                  </div>
                )}

                {/* Step 3: review */}
                {step === 3 && (
                  <div>
                    <ReviewGroup
                      title="Reservation and guest details"
                      onEdit={() => setStep(1)}
                      rows={[
                        {
                          label: "Reservation date and time",
                          value: formData.date ? (
                            <>
                              {formatDateLong(formData.date)} at {formatTime(formData.time)}
                              {isHappyHour(formData.time) && (
                                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#E8A33D]/25 px-2 py-0.5 text-xs font-medium text-[#6b3d08]">
                                  Happy hour
                                </span>
                              )}
                            </>
                          ) : (
                            "Not set"
                          ),
                        },
                        { label: "Number of guests", value: `${guestsNumber} ${guestsNumber === 1 ? "guest" : "guests"}` },
                        { label: "Full name", value: formData.name },
                        { label: "Email address", value: formData.email },
                        { label: "Phone number", value: formData.phone },
                      ]}
                    />
                    {preferences.length > 0 && (
                      <ReviewGroup title="Occasion details" onEdit={() => setStep(2)} rows={preferences} />
                    )}
                    {message && (
                      <div role="alert" className="mt-2 rounded-lg border border-red-800/30 bg-red-800/10 p-4 text-sm text-red-900">
                        <p>{message}</p>
                        {/2 reservations/i.test(message) && <ReservationLimitContact />}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="mt-10 flex flex-col-reverse gap-3 border-t border-[#240a08]/15 pt-8 sm:flex-row sm:justify-between">
                {step > 1 ? (
                  <button type="button" onClick={() => setStep(step - 1)} className={quietBtn}>
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    Back
                  </button>
                ) : (
                  <span />
                )}

                {step < steps.length ? (
                  <button type="button" onClick={() => setStep(step + 1)} disabled={!isStepValid()} className={primaryBtn}>
                    Continue
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={loading || !isStepValid()}
                    className={primaryBtn}
                  >
                    {loading ? "Sending request…" : "Send reservation request"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Summary and hours */}
          <InfoPanel
            summary={{
              date: formData.date,
              time: formData.time,
              guests: formData.guests,
            }}
          />
        </div>
      </div>
    </div>
  )
}