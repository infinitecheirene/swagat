"use client"

import { useState, useEffect, useMemo, type ReactNode } from "react"
import Link from "next/link"
import { Check, CheckCircle, ChevronLeft, ChevronRight, Clock, GlassWater } from "lucide-react"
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

/* ============================== helpers ============================== */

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

const inputCls =
  "w-full rounded-lg border border-white/15 bg-white/[0.04] px-4 py-3 text-base text-white placeholder:text-white/35 transition-colors focus:border-[#E8A33D] focus:outline-none focus:ring-2 focus:ring-[#E8A33D]/30 aria-[invalid=true]:border-red-400"
const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#E8A33D] px-6 font-semibold text-[#14130F] transition-colors hover:bg-[#F2B658] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
const quietBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/20 px-6 font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"

/* ============================== small components ============================== */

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
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-medium text-white">
        {label}
        {optional && <span className="text-xs font-normal text-white/40">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-white/50">{hint}</p>
      )}
    </div>
  )
}

function ReservationLimitContact() {
  return (
    <p className="mt-2 text-xs leading-5 text-amber-100/80">
      Need more reservations for this date?{" "}
      <a className="font-medium text-[#F2B658] underline underline-offset-2" href={`tel:${ADMIN_PHONE}`}>
        Call the admin team
      </a>
      {" or "}
      <a
        className="font-medium text-[#F2B658] underline underline-offset-2"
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
    <section className="border-t border-white/10 py-5 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-lg font-medium text-[#f1e9db]">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="rounded text-sm text-[#E8A33D] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
        >
          Edit
        </button>
      </div>
      <dl className="space-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[10rem_1fr]">
            <dt className="text-white/50">{row.label}</dt>
            <dd className="break-words text-white">{row.value}</dd>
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
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]",
                  done && "border-[#E8A33D] bg-[#E8A33D] text-[#14130F] hover:bg-[#F2B658]",
                  active && "border-[#E8A33D] text-[#E8A33D]",
                  !done && !active && "cursor-default border-white/20 text-white/40",
                )}
              >
                {done ? <Check className="h-4 w-4" aria-hidden="true" /> : n}
              </button>
              {i < steps.length - 1 && (
                <span className={cn("mx-2 h-px flex-1", done ? "bg-[#E8A33D]" : "bg-white/15")} aria-hidden="true" />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function InfoPanel({ summary }: { summary: { date: string; time: string; guests: string } }) {
  const hasBooking = summary.date || summary.time
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-xl border border-white/10 bg-[#1D1B14] p-5 sm:p-6">
        <h2 className="font-display text-lg font-medium text-[#f1e9db]">Opening hours</h2>
        <dl className="mt-4 space-y-4 text-sm">
          <div className="flex gap-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E8A33D]" aria-hidden="true" />
            <div>
              <dt className="font-medium text-white">Open daily</dt>
              <dd className="text-white/60">11:00 AM to 11:00 PM</dd>
            </div>
          </div>
          <div className="flex gap-3">
            <GlassWater className="mt-0.5 h-4 w-4 shrink-0 text-[#E8A33D]" aria-hidden="true" />
            <div>
              <dt className="font-medium text-white">Happy hour</dt>
              <dd className="text-white/60">3:00 PM to 7:00 PM</dd>
            </div>
          </div>
        </dl>
        <p className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-white/50">
          Tables can be requested until 10:00 PM.
        </p>
      </div>

      {hasBooking && (
        <div className="rounded-xl border border-[#E8A33D]/30 bg-[#E8A33D]/[0.06] p-5">
          <h2 className="font-display text-lg font-medium text-[#f1e9db]">Your reservation</h2>
          <p className="mt-3 text-sm text-white/75">
            {summary.date ? formatDateLong(summary.date) : "Choose a date"}
            {summary.time && ` at ${formatTime(summary.time)}`}
          </p>
          <p className="mt-1 text-sm text-white/55">
            {summary.guests} {summary.guests === "1" ? "guest" : "guests"}
          </p>
          {summary.time && isHappyHour(summary.time) && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#E8A33D]/15 px-2.5 py-1 text-xs font-medium text-[#F2B658]">
              <GlassWater className="h-3.5 w-3.5" aria-hidden="true" />
              During happy hour
            </p>
          )}
        </div>
      )}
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

  const pageCls = "min-h-screen bg-[#170503] px-4 pb-16 pt-28 text-white sm:pt-32"

  /* ---------- success ---------- */

  if (message === "success") {
    return (
      <div className={cn(pageCls, "flex items-start justify-center sm:items-center")}>
        <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#1D1B14] p-8 text-center sm:p-10">
          <CheckCircle className="mx-auto h-12 w-12 text-[#E8A33D]" aria-hidden="true" />
          <h1 className="mt-5 font-display text-3xl font-medium text-[#f1e9db]">Request received</h1>
          <p className="mt-3 text-sm leading-6 text-white/65">
            Thank you for choosing Swagat. Your table reservation is pending review. We’ll email you once it’s confirmed.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <Link href="/reservation-history" className={primaryBtn}>
              View my reservations
            </Link>
            <button type="button" onClick={resetForm} className={quietBtn}>
              Make another reservation
            </button>
            <Link href="/menu" className="text-sm text-white/60 underline-offset-2 hover:text-white hover:underline">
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

  return (
    <div className={pageCls}>
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-8 max-w-2xl">
          <h1 className="font-display text-4xl font-medium text-[#f1e9db] sm:text-5xl">Reserve a table</h1>
          <p className="mt-3 text-sm leading-6 text-white/60">
            Tell us about your visit. Our team confirms every reservation by email.
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
          {/* Form card */}
          <div className="min-w-0 rounded-xl border border-white/10 bg-[#1D1B14]">
            <div className="border-b border-white/10 px-5 py-5 sm:px-8">
              <Stepper step={step} onJump={setStep} />
              <p className="mt-4 text-sm text-white/50">
                Step {step} of {steps.length}
                <span className="text-white/30"> · </span>
                <span className="font-medium text-white">{current.label}</span>
              </p>
            </div>

            <div className="px-5 py-7 sm:px-8 sm:py-8">
              <h2 className="font-display text-2xl font-medium text-[#f1e9db]">{current.title}</h2>
              <p className="mt-1.5 text-sm text-white/60">{current.desc}</p>

              <div className="mt-7">
                {step === 1 && (
                  <section>
                    <h3 className="font-display text-lg font-medium text-[#f1e9db]">Guest information</h3>
                    <div className="mt-4 grid gap-5 sm:grid-cols-2">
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
                      <Field
                        id="email"
                        label="Email address"
                        error={emailError}
                      >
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
                    </div>
                  </section>
                )}

                {/* Occasion details */}
                {step === 2 && (
                  <div className="space-y-5">
                    <fieldset>
                      <legend className="mb-1.5 flex w-full items-baseline justify-between gap-3 text-sm font-medium text-white">
                        Occasion
                        <span className="text-xs font-normal text-white/40">Optional</span>
                      </legend>
                      <div className="mt-2.5 flex flex-wrap gap-2">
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
                                "rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]",
                                selected
                                  ? "border-[#E8A33D] bg-[#E8A33D]/15 text-[#F2B658]"
                                  : "border-white/15 text-white/70 hover:border-white/30 hover:text-white",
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

                {/* Reservation date and time */}
                {step === 1 && (
                  <section className="mt-8">
                    <h3 className="font-display text-lg font-medium text-[#f1e9db]">Reservation details</h3>
                    <div className="mt-4 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="max-w-xs">
                          <Field id="guests" label="Number of guests">
                            <select
                              id="guests"
                              name="guests"
                              value={formData.guests}
                              onChange={handleChange}
                              className={cn(inputCls, "appearance-none")}
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                                <option key={num} value={num} className="bg-[#1D1B14] text-white">
                                  {num} {num === 1 ? "guest" : "guests"}
                                </option>
                              ))}
                            </select>
                          </Field>
                        </div>
                        <div className="max-w-xs">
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
                              className={cn(inputCls, "[color-scheme:dark]")}
                            />
                          </Field>
                          {!checkingBookings && formData.date && isDailyLimitReached() && <ReservationLimitContact />}
                        </div>
                      </div>

                      <fieldset>
                        <legend className="mb-1.5 flex w-full items-baseline justify-between gap-3 text-sm font-medium text-white">
                          Reservation time
                          <span className="inline-flex items-center gap-1.5 text-xs font-normal text-white/55">
                            <span className="h-2 w-2 rounded-full bg-[#E8A33D]" aria-hidden="true" />
                            Happy hour, 3 PM to 7 PM
                          </span>
                        </legend>

                        {!formData.date ? (
                          <p className="rounded-lg border border-dashed border-white/15 px-4 py-6 text-center text-sm text-white/50">
                            Pick a date to see available times.
                          </p>
                        ) : noSlotsLeft ? (
                          <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-4 text-sm text-red-200">
                            No more times are available on this date. Please choose another day.
                          </p>
                        ) : (
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {SLOTS.map((slot) => {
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
                                    "relative h-11 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]",
                                    selected
                                      ? "border-[#E8A33D] bg-[#E8A33D] text-[#14130F]"
                                      : "border-white/15 bg-white/[0.03] text-white/85 hover:border-white/35",
                                    disabled && "cursor-not-allowed text-white/25 line-through hover:border-white/15",
                                  )}
                                >
                                  {formatTime(slot)}
                                  {happy && !disabled && (
                                    <span
                                      className={cn(
                                        "absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full",
                                        selected ? "bg-[#14130F]" : "bg-[#E8A33D]",
                                      )}
                                      aria-hidden="true"
                                    />
                                  )}
                                  {happy && !disabled && <span className="sr-only"> (happy hour)</span>}
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </fieldset>

                    </div>
                  </section>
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
                                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[#E8A33D]/15 px-2 py-0.5 text-xs font-medium text-[#F2B658]">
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
                      <div role="alert" className="mt-2 rounded-lg border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
                        <p>{message}</p>
                        {/2 reservations/i.test(message) && <ReservationLimitContact />}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="mt-9 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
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

          {/* Info panel */}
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