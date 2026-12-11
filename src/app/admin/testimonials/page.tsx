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
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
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

type TestimonialFilter = "all" | Testimonial["status"]
type TestimonialForm = Omit<Testimonial, "id" | "created_at">

const ITEMS_PER_PAGE = 10
const initialFormData: TestimonialForm = {
  client_name: "",
  client_email: "",
  rating: 5,
  message: "",
  status: "pending",
}

const statusLabels: Record<Testimonial["status"], string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
}

const statusStyles: Record<Testimonial["status"], string> = {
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

export default function TestimonialsAdmin() {
  const router = useRouter()
  const { toast } = useToast()
  const storeToken = useAuthStore((state) => state.token)
  const [token, setToken] = useState<string | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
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

  function resetForm() {
    setFormData(initialFormData)
    setEditingId(null)
    setIsAdding(false)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      resetForm()
      setCurrentPage(1)
      await fetchTestimonials()
    } catch (error) {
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

  async function handleDelete(id: number) {
    if (!confirm("Are you sure you want to delete this testimonial?")) return
    if (!token) {
      toast({
        title: "Authentication required",
        description: "Please sign in again before managing testimonials.",
        variant: "destructive",
      })
      return
    }

    try {
      const response = await fetch(`/api/testimonials/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.message || "Failed to delete testimonial")

      toast({ title: "Success", description: "Testimonial deleted successfully." })
      await fetchTestimonials()
    } catch (error) {
      console.error("Error deleting testimonial:", error instanceof Error ? error.name : "Unknown error")
      toast({
        title: "Couldn’t delete testimonial",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    }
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
    setIsAdding(true)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const summaryCards = [
    { label: "Total", value: testimonials.length, icon: MessageSquare, color: "text-[#370a06]" },
    { label: "Pending", value: statusCounts.pending, icon: Clock3, color: "text-amber-700" },
    { label: "Approved", value: statusCounts.approved, icon: CheckCircle2, color: "text-emerald-700" },
    { label: "Rejected", value: statusCounts.rejected, icon: XCircle, color: "text-rose-700" },
  ]

  const filterOptions: { value: TestimonialFilter; label: string; count: number }[] = [
    { value: "all", label: "All reviews", count: testimonials.length },
    { value: "pending", label: "Pending", count: statusCounts.pending },
    { value: "approved", label: "Published", count: statusCounts.approved },
    { value: "rejected", label: "Declined", count: statusCounts.rejected },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <section
        aria-label="Testimonial summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#c7ad78]/30 xl:grid-cols-4"
      >
        {summaryCards.map(({ label, value, icon: Icon, color }, index) => (
          <div
            key={label}
            className={`flex items-center gap-3 p-4 sm:gap-4 sm:p-5 ${index === 0 ? "bg-[#370a06] text-[#f3e8d6]" : "bg-[#fffdf8]"}`}
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${index === 0 ? "bg-white/10 text-[#f2d69b]" : `bg-[#f7f2e8] ${color}`}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className={`text-2xl font-semibold leading-none tabular-nums ${index === 0 ? "text-[#f2d69b]" : "text-[#370a06]"}`}>{value}</p>
              <p className={`mt-1.5 truncate text-sm ${index === 0 ? "text-[#e9dfd0]/75" : "text-[#7a6350]"}`}>{label}</p>
            </div>
          </div>
        ))}
      </section>

      {isAdding && (
        <Card className="overflow-hidden border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm">
          <CardHeader className="border-b border-[#c7ad78]/25 bg-[#f7f2e8] px-5 py-4 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9b552d]">Review details</p>
                <CardTitle className="mt-1 font-serif text-xl text-[#370a06]">
                  {editingId ? "Edit testimonial" : "Create testimonial"}
                </CardTitle>
              </div>
              <span className="rounded-full border border-[#c7ad78]/40 bg-white/70 px-3 py-1 text-xs font-medium text-[#74675c]">
                {editingId ? `Review #${editingId}` : "Manual entry"}
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-5 sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-5">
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
                    className="border-[#d7c9b4] bg-white focus-visible:ring-[#9b552d]"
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
                    className="border-[#d7c9b4] bg-white focus-visible:ring-[#9b552d]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="testimonial-rating" className="text-sm font-medium text-[#3d3029]">
                    Guest rating
                  </label>
                  <Select
                    value={String(formData.rating)}
                    onValueChange={(value) => setFormData({ ...formData, rating: Number(value) })}
                  >
                    <SelectTrigger id="testimonial-rating" className="border-[#d7c9b4] bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <SelectItem key={rating} value={String(rating)}>
                          {rating} {rating === 1 ? "star" : "stars"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="testimonial-status" className="text-sm font-medium text-[#3d3029]">
                    Publishing status
                  </label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => {
                      if (value === "pending" || value === "approved" || value === "rejected") {
                        setFormData({ ...formData, status: value })
                      }
                    }}
                  >
                    <SelectTrigger id="testimonial-status" className="border-[#d7c9b4] bg-white">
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
                  rows={4}
                  className="min-h-28 resize-y border-[#d7c9b4] bg-white focus-visible:ring-[#9b552d]"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#c7ad78]/20 pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  disabled={isSaving}
                  className="border-[#c7ad78]/50 text-[#4f4036] hover:bg-[#f7f2e8]"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="bg-[#370a06] text-white hover:bg-[#54170f]">
                  {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  {isSaving ? "Saving..." : editingId ? "Save changes" : "Create testimonial"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <section aria-labelledby="testimonial-list-title" className="space-y-4 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-1">
            <div>
              <h2 id="testimonial-list-title" className="font-serif text-xl font-semibold text-[#370a06]">
                Guest feedback
              </h2>
              <p className="mt-1 text-sm text-[#7a6350]">Review submissions and manage what appears on the website.</p>
            </div>
            <Button
              type="button"
              onClick={() => (isAdding ? resetForm() : setIsAdding(true))}
              className="shrink-0 bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
            >
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              {isAdding ? "Close form" : "Add testimonial"}
            </Button>
          </div>
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a7b6e]" aria-hidden="true" />
            <Input
              aria-label="Search testimonials"
              placeholder="Search name, email, or message..."
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value)
                setCurrentPage(1)
              }}
              className="border-[#c7ad78]/50 bg-[#fffdf8] pl-9 text-[#370a06] placeholder:text-[#9b8068] focus-visible:ring-[#9b552d]"
            />
          </div>
        </div>

        <div role="tablist" aria-label="Filter by testimonial status" className="-mx-1 flex w-max max-w-full gap-2 overflow-x-auto px-1 pb-1">
          {filterOptions.map((option) => {
            const active = statusFilter === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(option.value)
                  setCurrentPage(1)
                }}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d] ${
                  active
                    ? "border-[#370a06] bg-[#370a06] text-[#fffdf8]"
                    : "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
                }`}
              >
                {option.label}
                <span className={`text-xs tabular-nums ${active ? "text-[#f2d69b]" : "text-[#9b8068]"}`}>
                  {option.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="border-t border-[#c7ad78]/25 pt-4">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading testimonials">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="animate-pulse rounded-xl border border-[#c7ad78]/25 p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#c7ad78]/25" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/2 rounded bg-[#c7ad78]/25" />
                      <div className="h-3 w-1/3 rounded bg-[#c7ad78]/20" />
                    </div>
                  </div>
                  <div className="mt-5 h-4 w-24 rounded bg-[#c7ad78]/20" />
                  <div className="mt-4 space-y-2">
                    <div className="h-3 w-full rounded bg-[#c7ad78]/20" />
                    <div className="h-3 w-4/5 rounded bg-[#c7ad78]/20" />
                    <div className="h-3 w-2/3 rounded bg-[#c7ad78]/20" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-10 text-center">
              <p className="font-medium text-rose-900">Couldn’t load testimonials</p>
              <p className="mt-1 text-sm text-rose-800">{loadError}</p>
              <Button
                type="button"
                onClick={() => void fetchTestimonials()}
                className="mt-4 bg-[#370a06] text-white hover:bg-[#54170f]"
              >
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : paginatedTestimonials.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#c7ad78]/50 bg-[#fdfaf4] px-5 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f1e9db] text-[#9b552d]">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-serif text-lg font-semibold text-[#370a06]">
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
                  className="mt-4 border-[#c7ad78]/50 text-[#4f4036] hover:bg-[#f7f2e8]"
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <>
            <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
              {paginatedTestimonials.map((testimonial) => (
                <article
                  key={testimonial.id}
                  className="flex min-w-0 flex-col rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4 transition-colors hover:bg-[#fdfaf4] sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f1e9db] font-serif text-lg font-semibold text-[#54170f]">
                      {testimonial.client_name.trim().charAt(0).toUpperCase() || "G"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-[#2c211c]">{testimonial.client_name}</h3>
                      <p className="mt-0.5 truncate text-sm text-[#74675c]">{testimonial.client_email}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyles[testimonial.status]}`}>
                      {statusLabels[testimonial.status]}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-0.5" aria-label={`${testimonial.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <Star
                          key={rating}
                          className={`h-4 w-4 ${rating <= testimonial.rating ? "fill-[#d9982e] text-[#d9982e]" : "text-[#ded5c8]"}`}
                          aria-hidden="true"
                        />
                      ))}
                      <span className="ml-1.5 text-xs font-medium text-[#74675c]">{testimonial.rating}/5</span>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#8a7b6e]">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatCreatedAt(testimonial.created_at)}
                    </span>
                  </div>

                  <p className="mt-4 min-h-20 flex-1 whitespace-pre-wrap break-words rounded-lg bg-[#fdfaf4] p-4 text-sm leading-6 text-[#4f4036]">
                    {testimonial.message}
                  </p>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#c7ad78]/20 pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(testimonial)}
                      aria-label={`Edit testimonial from ${testimonial.client_name}`}
                      className="border-[#c7ad78]/50 text-[#4f4036] hover:bg-[#f7f2e8]"
                    >
                      <Edit2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDelete(testimonial.id)}
                      aria-label={`Delete testimonial from ${testimonial.client_name}`}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                    >
                      <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-lg border border-[#c7ad78]/30 lg:block">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="border-b border-[#c7ad78]/30 bg-[#f7f2e8]">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">Guest</th>
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">Rating</th>
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">Review</th>
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">Status</th>
                    <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">Submitted</th>
                    <th scope="col" className="w-36 px-4 py-3 text-right font-medium text-[#370a06]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c7ad78]/25">
                  {paginatedTestimonials.map((testimonial) => (
                    <tr key={testimonial.id} className="transition-colors hover:bg-[#f7f2e8]/70">
                      <td className="max-w-[13rem] px-4 py-3">
                        <p className="truncate font-medium text-[#370a06]">{testimonial.client_name}</p>
                        <p className="truncate text-xs text-[#7a6350]">{testimonial.client_email}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-medium text-[#7a6350]" aria-label={`${testimonial.rating} out of 5 stars`}>
                          <Star className="h-4 w-4 fill-[#d9982e] text-[#d9982e]" aria-hidden="true" />
                          {testimonial.rating}/5
                        </span>
                      </td>
                      <td className="max-w-[24rem] px-4 py-3 text-[#4f4036]">
                        <p className="line-clamp-2 whitespace-pre-wrap break-words leading-5" title={testimonial.message}>
                          {testimonial.message}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyles[testimonial.status]}`}>
                          {statusLabels[testimonial.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#7a6350]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-[#9b8068]" aria-hidden="true" />
                          {formatCreatedAt(testimonial.created_at)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(testimonial)}
                            aria-label={`Edit testimonial from ${testimonial.client_name}`}
                            className="border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
                          >
                            <Edit2 className="mr-1 h-4 w-4" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => void handleDelete(testimonial.id)}
                            aria-label={`Delete testimonial from ${testimonial.client_name}`}
                            className="h-9 w-9 border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>

        {!loading && !loadError && filteredTestimonials.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-[#c7ad78]/25 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#74675c]">
              Showing {startIdx + 1}–{Math.min(endIdx, filteredTestimonials.length)} of {filteredTestimonials.length}
            </p>
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                  className="border-[#c7ad78]/50 text-[#4f4036]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <span className="whitespace-nowrap text-sm tabular-nums text-[#74675c]">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                  className="border-[#c7ad78]/50 text-[#4f4036]"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
