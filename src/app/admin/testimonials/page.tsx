"use client"

import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Edit2,
  Eye,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  XCircle,
} from "lucide-react"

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
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/store/authStore"

interface Testimonial {
  id: number
  client_name: string
  client_email: string
  rating: number
  message: string
  status: "pending" | "approved" | "rejected"
  created_at: string
}

type TestimonialStatus = Testimonial["status"]
type TestimonialFilter = "all" | TestimonialStatus
type TestimonialForm = Omit<Testimonial, "id" | "created_at">

const ITEMS_PER_PAGE = 10
const initialFormData: TestimonialForm = {
  client_name: "",
  client_email: "",
  rating: 5,
  message: "",
  status: "pending",
}

const primaryBtn = "bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
const outlineBtn = "border-[#c7ad78]/60 bg-[#fffdf8] text-[#370a06] hover:bg-[#f7f2e8]"
const fieldClass = "border-[#d7c9b4] bg-white focus-visible:ring-[#9b552d]"
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a33d]"

const statusLabels: Record<TestimonialStatus, string> = {
  pending: "Pending",
  approved: "Published",
  rejected: "Declined",
}

const statusStyles: Record<TestimonialStatus, string> = {
  pending: "border-amber-300 bg-amber-50 text-amber-900",
  approved: "border-emerald-300 bg-emerald-50 text-emerald-900",
  rejected: "border-rose-300 bg-rose-50 text-rose-900",
}

function formatCreatedAt(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })
}

function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden="true"
          className={cn("h-4 w-4", value <= rating ? "fill-[#d9982e] text-[#d9982e]" : "text-[#ded5c8]")}
        />
      ))}
    </span>
  )
}

function StatusPill({ status }: { status: TestimonialStatus }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium",
        statusStyles[status],
      )}
    >
      {statusLabels[status]}
    </span>
  )
}

function StarPicker({
  value,
  onChange,
  labelId,
  disabled,
}: {
  value: number
  onChange: (value: number) => void
  labelId: string
  disabled?: boolean
}) {
  return (
    <div role="group" aria-labelledby={labelId} className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
          aria-pressed={n === value}
          onClick={() => onChange(n)}
          className={cn(focusRing, "rounded p-1 disabled:opacity-60")}
        >
          <Star
            aria-hidden="true"
            className={cn(
              "h-7 w-7 transition-colors",
              n <= value ? "fill-[#d9982e] text-[#d9982e]" : "text-[#d9cdb9] hover:text-[#d9982e]/60",
            )}
          />
        </button>
      ))}
      <span className="ml-2 text-sm tabular-nums text-[#74675c]">{value}/5</span>
    </div>
  )
}

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading testimonials">
      <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="animate-pulse rounded-2xl border border-[#c7ad78]/25 p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#c7ad78]/25" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/2 rounded bg-[#c7ad78]/25" />
                <div className="h-3 w-1/3 rounded bg-[#c7ad78]/20" />
              </div>
              <div className="h-6 w-16 rounded-full bg-[#c7ad78]/20" />
            </div>
            <div className="mt-5 space-y-2">
              <div className="h-3 w-full rounded bg-[#c7ad78]/20" />
              <div className="h-3 w-4/5 rounded bg-[#c7ad78]/20" />
              <div className="h-3 w-2/3 rounded bg-[#c7ad78]/20" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-2xl border border-[#c7ad78]/30 lg:block">
        <div className="h-11 border-b border-[#c7ad78]/25 bg-[#f7f2e8]/70" />
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex animate-pulse items-center gap-8 border-b border-[#c7ad78]/20 px-5 py-4 last:border-b-0"
          >
            <div className="flex w-56 items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-[#c7ad78]/25" />
              <div className="space-y-2">
                <div className="h-4 w-28 rounded bg-[#c7ad78]/25" />
                <div className="h-3 w-36 rounded bg-[#c7ad78]/20" />
              </div>
            </div>
            <div className="h-4 w-24 rounded bg-[#c7ad78]/20" />
            <div className="h-4 flex-1 rounded bg-[#c7ad78]/20" />
            <div className="h-6 w-20 rounded-full bg-[#c7ad78]/20" />
            <div className="h-9 w-28 rounded-lg bg-[#c7ad78]/20" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TestimonialsAdmin() {
  const router = useRouter()
  const { toast } = useToast()
  const storeToken = useAuthStore((state) => state.token)
  const [token, setToken] = useState<string | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [viewTarget, setViewTarget] = useState<Testimonial | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<TestimonialFilter>("all")
  const [formData, setFormData] = useState<TestimonialForm>(initialFormData)

  useEffect(() => {
    const storedToken = storeToken || localStorage.getItem("auth_token")
    if (!storedToken) {
      router.replace("/login?redirect=/admin/testimonials")
      return
    }

    setToken(storedToken)
    setAuthReady(true)
  }, [router, storeToken])

  const fetchTestimonials = useCallback(async () => {
    if (!authReady) return

    if (!token) {
      setLoading(false)
      setLoadError("Administrator authentication is required. Please sign in again.")
      return
    }

    try {
      setLoading(true)
      setLoadError(null)
      const response = await fetch("/api/testimonials?admin=true", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.message || "Failed to fetch testimonials")

      const list = Array.isArray(result) ? result : result?.data
      if (!Array.isArray(list)) throw new Error("The service returned invalid testimonial data.")
      setTestimonials(list)
    } catch (error) {
      const message = getUserFriendlyErrorMessage(error, "Unable to load testimonials. Please try again.")
      console.error("Error fetching testimonials:", error instanceof Error ? error.name : "Unknown error")
      setLoadError(message)
      toast({ title: "Couldn’t load testimonials", description: message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [authReady, token, toast])

  useEffect(() => {
    void fetchTestimonials()
  }, [fetchTestimonials])

  const statusCounts = testimonials.reduce(
    (counts, testimonial) => {
      counts[testimonial.status] += 1
      return counts
    },
    { pending: 0, approved: 0, rejected: 0 },
  )

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const filteredTestimonials = testimonials.filter(
    (testimonial) =>
      (statusFilter === "all" || testimonial.status === statusFilter) &&
      (!normalizedSearch ||
        testimonial.client_name.toLowerCase().includes(normalizedSearch) ||
        testimonial.client_email.toLowerCase().includes(normalizedSearch) ||
        testimonial.message.toLowerCase().includes(normalizedSearch)),
  )
  const totalPages = Math.max(1, Math.ceil(filteredTestimonials.length / ITEMS_PER_PAGE))
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE
  const endIdx = startIdx + ITEMS_PER_PAGE
  const paginatedTestimonials = filteredTestimonials.slice(startIdx, endIdx)

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages)
  }, [currentPage, totalPages])

  function openAdd() {
    setFormData(initialFormData)
    setEditingId(null)
    setFormOpen(true)
  }

  function closeForm() {
    if (isSaving) return
    setFormOpen(false)
    setEditingId(null)
    setFormData(initialFormData)
  }

  function handleEdit(testimonial: Testimonial) {
    setFormData({
      client_name: testimonial.client_name,
      client_email: testimonial.client_email,
      rating: testimonial.rating,
      message: testimonial.message,
      status: testimonial.status,
    })
    setEditingId(testimonial.id)
    setFormOpen(true)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving) return
    if (!token) {
      toast({
        title: "Authentication required",
        description: "Please sign in again before managing testimonials.",
        variant: "destructive",
      })
      return
    }

    setIsSaving(true)
    try {
      const url = editingId ? `/api/testimonials/${editingId}` : "/api/testimonials?admin=true"
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify(formData),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.message || "Failed to save testimonial")

      toast({
        title: "Success",
        description: editingId ? "Testimonial updated successfully." : "Testimonial created successfully.",
      })
      setIsSaving(false)
      setFormOpen(false)
      setEditingId(null)
      setFormData(initialFormData)
      if (!editingId) setCurrentPage(1)
      await fetchTestimonials()
    } catch (error) {
      // The modal stays open so the entered details aren't lost.
      console.error("Error saving testimonial:", error instanceof Error ? error.name : "Unknown error")
      toast({
        title: "Couldn’t save testimonial",
        description: getUserFriendlyErrorMessage(error, "Please check the details and try again."),
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function confirmDelete() {
    const testimonial = deleteTarget
    if (!testimonial || deletingId !== null) return
    if (!token) {
      toast({
        title: "Authentication required",
        description: "Please sign in again before managing testimonials.",
        variant: "destructive",
      })
      return
    }

    setDeletingId(testimonial.id)
    try {
      const response = await fetch(`/api/testimonials/${testimonial.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.message || "Failed to delete testimonial")

      setDeleteTarget(null)
      toast({ title: "Success", description: "Testimonial deleted successfully." })
      await fetchTestimonials()
    } catch (error) {
      console.error("Error deleting testimonial:", error instanceof Error ? error.name : "Unknown error")
      toast({
        title: "Couldn’t delete testimonial",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    } finally {
      setDeletingId(null)
    }
  }

  function changeFilter(value: TestimonialFilter) {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  const isDeleting = deletingId !== null

  const summaryCards: {
    value: TestimonialFilter
    label: string
    count: number
    icon: typeof MessageSquare
    color: string
  }[] = [
    { value: "all", label: "All reviews", count: testimonials.length, icon: MessageSquare, color: "text-[#370a06]" },
    { value: "pending", label: "Pending", count: statusCounts.pending, icon: Clock3, color: "text-amber-700" },
    { value: "approved", label: "Published", count: statusCounts.approved, icon: CheckCircle2, color: "text-emerald-700" },
    { value: "rejected", label: "Declined", count: statusCounts.rejected, icon: XCircle, color: "text-rose-700" },
  ]

  /* Row actions shared by the card and table layouts */
  const renderViewButton = (testimonial: Testimonial, labeled = false) => (
    <Button
      type="button"
      variant="outline"
      size={labeled ? "default" : "icon"}
      aria-label={`View testimonial from ${testimonial.client_name}`}
      title="View"
      onClick={() => setViewTarget(testimonial)}
      className={cn("shrink-0", outlineBtn, labeled ? "h-10 flex-1" : "h-9 w-9")}
    >
      <Eye className={cn("h-4 w-4", labeled && "mr-2")} aria-hidden="true" />
      {labeled && "View"}
    </Button>
  )

  const renderEditButton = (testimonial: Testimonial, labeled = false) => (
    <Button
      type="button"
      variant="outline"
      size={labeled ? "default" : "icon"}
      aria-label={`Edit testimonial from ${testimonial.client_name}`}
      title="Edit"
      onClick={() => handleEdit(testimonial)}
      className={cn("shrink-0", outlineBtn, labeled ? "h-10 flex-1" : "h-9 w-9")}
    >
      <Edit2 className={cn("h-4 w-4", labeled && "mr-2")} aria-hidden="true" />
      {labeled && "Edit"}
    </Button>
  )

  const renderDeleteButton = (testimonial: Testimonial) => (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Delete testimonial from ${testimonial.client_name}`}
      title="Delete"
      disabled={deletingId === testimonial.id}
      onClick={() => setDeleteTarget(testimonial)}
      className="h-9 w-9 shrink-0 text-rose-700 hover:bg-rose-50 hover:text-rose-800 focus-visible:ring-rose-500"
    >
      {deletingId === testimonial.id ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      )}
    </Button>
  )

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 text-[#370a06]">
      {/* Summary doubles as the status filter */}
      <section aria-label="Filter testimonials by status" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryCards.map(({ value, label, count, icon: Icon, color }) => {
          const active = statusFilter === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => changeFilter(value)}
              className={cn(
                focusRing,
                "flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors sm:gap-4 sm:p-5",
                active
                  ? "border-[#370a06] bg-[#370a06] text-[#f3e8d6]"
                  : "border-[#c7ad78]/35 bg-[#fffdf8] hover:bg-[#f7f2e8]",
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                  active ? "bg-white/10 text-[#f2d69b]" : cn("bg-[#f7f2e8]", color),
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block font-serif text-2xl font-semibold leading-none tabular-nums",
                    active ? "text-[#f2d69b]" : "text-[#370a06]",
                  )}
                >
                  {count}
                </span>
                <span className={cn("mt-1.5 block truncate text-sm", active ? "text-[#e9dfd0]/80" : "text-[#7a6350]")}>
                  {label}
                </span>
              </span>
            </button>
          )
        })}
      </section>

      <section aria-labelledby="testimonial-list-title" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7b6e]"
              aria-hidden="true"
            />
            <Input
              aria-label="Search testimonials"
              placeholder="Search name, email, or message..."
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value)
                setCurrentPage(1)
              }}
              className="h-10 border-[#c7ad78]/50 bg-[#fffdf8] pl-9 text-[#370a06] placeholder:text-[#9b8068] focus-visible:ring-[#9b552d]"
            />
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <h2 id="testimonial-list-title" className="text-sm font-normal text-[#6b5b4b] sm:hidden" aria-live="polite">
              {filteredTestimonials.length} {filteredTestimonials.length === 1 ? "review" : "reviews"}
            </h2>
            <Button type="button" onClick={openAdd} className={cn("h-10 shrink-0", primaryBtn)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Add testimonial
            </Button>
          </div>
        </div>

        {loading ? (
          <ListSkeleton />
        ) : loadError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-10 text-center">
            <p className="font-medium text-rose-900">Couldn’t load testimonials</p>
            <p className="mt-1 text-sm text-rose-800">{loadError}</p>
            <Button type="button" onClick={() => void fetchTestimonials()} className={cn("mt-4", primaryBtn)}>
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : paginatedTestimonials.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#c7ad78]/50 bg-[#fffdf8] px-5 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f1e8d8] text-[#704d1a]">
              <MessageSquare className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-serif text-xl font-semibold text-[#370a06]">
              {testimonials.length === 0 ? "No testimonials yet" : "No matching testimonials"}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#74675c]">
              {testimonials.length === 0
                ? "Guest submissions will appear here for review."
                : "Try another search or status filter to find a review."}
            </p>
            {testimonials.length > 0 && (searchTerm || statusFilter !== "all") ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchTerm("")
                  setStatusFilter("all")
                  setCurrentPage(1)
                }}
                className={cn("mt-4", outlineBtn)}
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            {/* CARD LAYOUT: mobile and tablet */}
            <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
              {paginatedTestimonials.map((testimonial) => (
                <article
                  key={testimonial.id}
                  className="flex min-w-0 flex-col rounded-2xl border border-[#c7ad78]/35 bg-[#fffdf8] p-4 shadow-sm sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-serif text-base font-semibold text-[#2c211c]">
                        {testimonial.client_name}
                      </h3>
                      <p className="truncate text-sm text-[#74675c]">{testimonial.client_email}</p>
                    </div>
                    <StatusPill status={testimonial.status} />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <Stars rating={testimonial.rating} />
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#8a7b6e]">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatCreatedAt(testimonial.created_at)}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-4 flex-1 whitespace-pre-wrap break-words rounded-xl bg-[#f7f2e8] p-3.5 text-sm leading-6 text-[#4f4036]">
                    {testimonial.message}
                  </p>

                  <div className="mt-3 flex items-center gap-2 border-t border-[#c7ad78]/25 pt-3">
                    {renderViewButton(testimonial, true)}
                    {renderEditButton(testimonial, true)}
                    {renderDeleteButton(testimonial)}
                  </div>
                </article>
              ))}
            </div>

            {/* TABLE LAYOUT: laptop and desktop */}
            <div className="hidden overflow-x-auto rounded-2xl border border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm lg:block">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b border-[#c7ad78]/30 bg-[#f7f2e8]/70 text-xs font-medium text-[#8b7b68]">
                  <tr>
                    <th scope="col" className="px-5 py-3">Guest</th>
                    <th scope="col" className="px-5 py-3">Rating</th>
                    <th scope="col" className="px-5 py-3">Review</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="px-5 py-3">Submitted</th>
                    <th scope="col" className="px-5 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c7ad78]/20">
                  {paginatedTestimonials.map((testimonial) => (
                    <tr key={testimonial.id} className="transition-colors hover:bg-[#f7f2e8]/50">
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setViewTarget(testimonial)}
                              title={testimonial.client_name}
                              className={cn(
                                focusRing,
                                "block max-w-[14rem] truncate rounded text-left font-serif text-base font-semibold hover:underline",
                              )}
                            >
                              {testimonial.client_name}
                            </button>
                            <p className="max-w-[14rem] truncate text-xs text-[#7a6350]" title={testimonial.client_email}>
                              {testimonial.client_email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <Stars rating={testimonial.rating} />
                      </td>
                      <td className="max-w-[22rem] px-5 py-3.5 text-[#4f4036]">
                        <p className="line-clamp-2 whitespace-pre-wrap break-words leading-5" title={testimonial.message}>
                          {testimonial.message}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={testimonial.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-[#7a6350]">
                        {formatCreatedAt(testimonial.created_at)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          {renderViewButton(testimonial)}
                          {renderEditButton(testimonial)}
                          {renderDeleteButton(testimonial)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {!loading && !loadError && filteredTestimonials.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#74675c]">
              Showing {startIdx + 1}–{Math.min(endIdx, filteredTestimonials.length)} of {filteredTestimonials.length}
            </p>
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                  className={cn("h-10", outlineBtn)}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <span className="whitespace-nowrap text-sm tabular-nums text-[#74675c]">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                  className={cn("h-10", outlineBtn)}
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* View modal */}
      <Dialog open={viewTarget !== null} onOpenChange={(open) => !open && setViewTarget(null)}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] sm:max-w-2xl">
          {viewTarget && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3 pr-6">
                  <div className="min-w-0 text-left">
                    <DialogTitle className="break-words font-serif text-2xl font-medium leading-tight">
                      {viewTarget.client_name}
                    </DialogTitle>
                    <DialogDescription className="mt-0.5 text-[#6b5b4b]">
                      Review #{viewTarget.id} · submitted {formatCreatedAt(viewTarget.created_at)}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <dl className="grid gap-x-6 gap-y-4 rounded-xl border border-[#c7ad78]/25 bg-[#f7f2e8]/60 p-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs text-[#8b7b68]">Email</dt>
                  <dd className="mt-1 break-all text-sm">
                    <a href={`mailto:${viewTarget.client_email}`} className={cn(focusRing, "text-[#704d1a] hover:underline")}>
                      {viewTarget.client_email}
                    </a>
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[#8b7b68]">Rating</dt>
                  <dd className="mt-1 flex items-center gap-2 text-sm text-[#3d3024]">
                    <Stars rating={viewTarget.rating} />
                    <span className="tabular-nums">{viewTarget.rating}/5</span>
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[#8b7b68]">Status</dt>
                  <dd className="mt-1">
                    <StatusPill status={viewTarget.status} />
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-[#8b7b68]">Submitted</dt>
                  <dd className="mt-1 text-sm text-[#3d3024]">{formatCreatedAt(viewTarget.created_at)}</dd>
                </div>
              </dl>

              <section aria-labelledby="testimonial-full-message" className="min-w-0">
                <h3 id="testimonial-full-message" className="mb-2 text-sm font-semibold">
                  Testimonial
                </h3>
                <div className="min-h-24 whitespace-pre-wrap break-words rounded-xl bg-[#f7f2e8] p-4 text-sm leading-6 text-[#3d3024]">
                  {viewTarget.message}
                </div>
              </section>

              <DialogFooter className="gap-2 sm:justify-between sm:space-x-0">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    const target = viewTarget
                    setViewTarget(null)
                    setDeleteTarget(target)
                  }}
                  className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button type="button" variant="outline" onClick={() => setViewTarget(null)} className={outlineBtn}>
                    Close
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      const target = viewTarget
                      setViewTarget(null)
                      handleEdit(target)
                    }}
                    className={primaryBtn}
                  >
                    <Edit2 className="mr-2 h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add / edit modal */}
      <Dialog open={formOpen} onOpenChange={(open) => !open && closeForm()}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-medium">
              {editingId ? "Edit testimonial" : "Add testimonial"}
            </DialogTitle>
            <DialogDescription className="text-[#6b5b4b]">
              {editingId ? `Review #${editingId}` : "Enter a guest review manually."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="testimonial-client-name" className="text-sm font-medium text-[#3d3029]">
                  Guest name
                </label>
                <Input
                  id="testimonial-client-name"
                  value={formData.client_name}
                  onChange={(event) => setFormData({ ...formData, client_name: event.target.value })}
                  maxLength={100}
                  placeholder="e.g. Maya Santos"
                  required
                  disabled={isSaving}
                  className={fieldClass}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="testimonial-client-email" className="text-sm font-medium text-[#3d3029]">
                  Email address
                </label>
                <Input
                  id="testimonial-client-email"
                  type="email"
                  value={formData.client_email}
                  onChange={(event) => setFormData({ ...formData, client_email: event.target.value })}
                  maxLength={254}
                  placeholder="guest@example.com"
                  required
                  disabled={isSaving}
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <span id="testimonial-rating-label" className="text-sm font-medium text-[#3d3029]">
                  Guest rating
                </span>
                <StarPicker
                  labelId="testimonial-rating-label"
                  value={formData.rating}
                  onChange={(rating) => setFormData({ ...formData, rating })}
                  disabled={isSaving}
                />
              </div>
              <div className="space-y-1.5 bg-[#fffdf8]">
                <label htmlFor="testimonial-status" className="text-sm font-medium text-[#3d3029]">
                  Publishing status
                </label>
                <Select
                  value={formData.status}
                  disabled={isSaving}
                  onValueChange={(value) => {
                    if (value === "pending" || value === "approved" || value === "rejected") {
                      setFormData({ ...formData, status: value })
                    }
                  }}
                >
                  <SelectTrigger id="testimonial-status" className={fieldClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending review</SelectItem>
                    <SelectItem value="approved">Published</SelectItem>
                    <SelectItem value="rejected">Declined</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="testimonial-message" className="text-sm font-medium text-[#3d3029]">
                  Testimonial
                </label>
                <span className="text-xs tabular-nums text-[#8a7b6e]">{formData.message.length}/500</span>
              </div>
              <Textarea
                id="testimonial-message"
                value={formData.message}
                onChange={(event) => setFormData({ ...formData, message: event.target.value })}
                maxLength={500}
                placeholder="Share what made the guest’s experience memorable..."
                required
                rows={5}
                disabled={isSaving}
                className={cn("min-h-28 resize-y", fieldClass)}
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeForm} disabled={isSaving} className={outlineBtn}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving} className={primaryBtn}>
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {isSaving ? "Saving..." : editingId ? "Save changes" : "Create testimonial"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}>
        <AlertDialogContent className="border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-2xl font-medium">Delete this testimonial?</AlertDialogTitle>
            <AlertDialogDescription className="break-words text-[#6b5b4b]">
              {deleteTarget
                ? `The ${deleteTarget.rating}-star review from ${deleteTarget.client_name} will be permanently deleted${
                    deleteTarget.status === "approved" ? " and removed from the website" : ""
                  }. This can’t be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className={outlineBtn}>
              Keep testimonial
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(event) => {
                // Keep the dialog open while the request runs; it closes itself on success.
                event.preventDefault()
                void confirmDelete()
              }}
              className="bg-rose-700 text-white hover:bg-rose-800 focus-visible:ring-rose-500"
            >
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isDeleting ? "Deleting..." : "Delete testimonial"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}