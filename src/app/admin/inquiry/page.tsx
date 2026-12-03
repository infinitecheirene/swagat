"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Inbox, Loader2, Mail, Phone, RefreshCw, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { toast } from "@/hooks/use-toast"
import { fetchApi } from "@/lib/api"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"

type InquiryStatus = "new" | "in_progress" | "resolved"
type InquiryFilter = "all" | InquiryStatus

interface Inquiry {
    id: number
    name: string
    email: string
    phone: string | null
    subject: string
    message: string
    status: InquiryStatus
    created_at: string
}

interface InquiryListResponse {
    success: boolean
    data: Inquiry[]
    meta: {
        current_page: number
        last_page: number
        total: number
    }
}

const PAGE_SIZE = 20
const primaryBtn = "bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
const filters: { value: InquiryFilter; label: string }[] = [
    { value: "all", label: "All inquiries" },
    { value: "new", label: "New" },
    { value: "in_progress", label: "In progress" },
    { value: "resolved", label: "Resolved" },
]

const subjectLabels: Record<string, string> = {
    reservation: "Reservation",
    "private-event": "Private event",
    banquet: "Banquet",
    general: "General enquiry",
}

const statusStyles: Record<InquiryStatus, string> = {
    new: "border-amber-300 bg-amber-50 text-amber-900",
    in_progress: "border-sky-300 bg-sky-50 text-sky-900",
    resolved: "border-emerald-300 bg-emerald-50 text-emerald-900",
}

function formatCreatedAt(value: string) {
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? "Date unavailable"
        : date.toLocaleString("en-PH", {
            dateStyle: "medium",
            timeStyle: "short",
        })
}

function InquirySkeleton() {
    return (
        <ul className="space-y-4" aria-busy="true" aria-label="Loading inquiries">
            {[0, 1, 2].map((item) => (
                <li key={item} className="animate-pulse rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-5">
                        <div className="min-w-0 flex-1">
                            <div className="h-5 w-2/5 rounded bg-[#c7ad78]/25" />
                            <div className="mt-3 h-3 w-1/4 rounded bg-[#c7ad78]/20" />
                        </div>
                        <div className="hidden h-10 w-36 rounded-lg bg-[#c7ad78]/20 sm:block" />
                    </div>
                    <div className="mt-5 h-4 w-1/3 rounded bg-[#c7ad78]/20" />
                    <div className="mt-4 space-y-2 rounded-lg bg-[#f7f2e8] p-4">
                        <div className="h-4 w-full rounded bg-[#c7ad78]/20" />
                        <div className="h-4 w-4/5 rounded bg-[#c7ad78]/20" />
                        <div className="h-4 w-2/3 rounded bg-[#c7ad78]/20" />
                    </div>
                </li>
            ))}
        </ul>
    )
}

export default function AdminInquiryPage() {
    const router = useRouter()
    const [token, setToken] = useState<string | null>(null)
    const [inquiries, setInquiries] = useState<Inquiry[]>([])
    const [filter, setFilter] = useState<InquiryFilter>("all")
    const [page, setPage] = useState(1)
    const [lastPage, setLastPage] = useState(1)
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [updatingId, setUpdatingId] = useState<number | null>(null)
    const [deletingId, setDeletingId] = useState<number | null>(null)

    useEffect(() => {
        const storedToken = localStorage.getItem("auth_token")
        if (!storedToken) {
            router.replace("/login?redirect=/admin/inquiry")
            return
        }
        setToken(storedToken)
    }, [router])

    const loadInquiries = useCallback(async () => {
        if (!token) return

        setLoading(true)
        setLoadError(null)
        const params = new URLSearchParams({
            page: String(page),
            per_page: String(PAGE_SIZE),
        })
        if (filter !== "all") params.set("status", filter)

        try {
            const response = await fetchApi<InquiryListResponse>(`/api/inquiries?${params}`, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            })
            if (!response.success || !Array.isArray(response.data) || !response.meta) {
                throw new Error("The inquiry service returned invalid data.")
            }
            if (page > response.meta.last_page && page > 1) {
                setPage(response.meta.last_page)
                return
            }
            setInquiries(response.data)
            setLastPage(response.meta.last_page)
            setTotal(response.meta.total)
        } catch (error) {
            const message = getUserFriendlyErrorMessage(error, "Unable to load inquiries. Please try again.")
            console.error("Failed to load admin inquiries:", error instanceof Error ? error.name : "Unknown error")
            setLoadError(message)
            toast.error("Couldn’t load inquiries", { description: message, id: "admin-inquiries-load-error" })
        } finally {
            setLoading(false)
        }
    }, [filter, page, token])

    useEffect(() => {
        void loadInquiries()
    }, [loadInquiries])

    async function updateStatus(inquiry: Inquiry, status: InquiryStatus) {
        if (!token || inquiry.status === status) return
        setUpdatingId(inquiry.id)

        try {
            await fetchApi(`/api/inquiries/${inquiry.id}`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ status }),
            })
            await loadInquiries()
            toast.success("Inquiry status updated.")
        } catch (error) {
            const message = getUserFriendlyErrorMessage(error, "Unable to update the inquiry. Please try again.")
            toast.error("Couldn’t update inquiry", { description: message })
        } finally {
            setUpdatingId(null)
        }
    }

    async function deleteInquiry(inquiry: Inquiry) {
        if (!token || !window.confirm(`Delete the inquiry from ${inquiry.name}? This cannot be undone.`)) return
        setDeletingId(inquiry.id)

        try {
            await fetchApi(`/api/inquiries/${inquiry.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            })
            toast.success("Inquiry deleted.")
            if (inquiries.length === 1 && page > 1) {
                setPage((current) => current - 1)
            } else {
                await loadInquiries()
            }
        } catch (error) {
            const message = getUserFriendlyErrorMessage(error, "Unable to delete the inquiry. Please try again.")
            toast.error("Couldn’t delete inquiry", { description: message })
        } finally {
            setDeletingId(null)
        }
    }

    function changeFilter(value: InquiryFilter) {
        setFilter(value)
        setPage(1)
    }

    return (
        <div className="mx-auto w-full max-w-7xl space-y-6 text-[#370a06]">
            <header className="flex flex-col gap-5 border-b border-[#c7ad78]/35 pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#c7ad78]/40 bg-[#fffdf8] text-[#704d1a] sm:flex">
                        <Inbox className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="mt-1 font-display text-3xl font-medium sm:text-4xl">Contact inbox</h2>
                        <p className="mt-1 text-sm text-[#6b5b4b]">Read and manage messages sent through the Swagat contact form.</p>
                    </div>
                </div>
                <Button
                    variant="outline"
                    onClick={() => void loadInquiries()}
                    disabled={loading}
                    className="w-full shrink-0 border-[#c7ad78]/60 bg-[#fffdf8] text-[#370a06] hover:bg-[#f7f2e8] sm:w-auto"
                >
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                    Refresh
                </Button>
            </header>

            <section
                className="flex flex-col gap-4 rounded-xl border border-[#c7ad78]/35 bg-[#fffdf8] p-4 sm:flex-row sm:items-center sm:justify-between"
                aria-label="Inquiry filters"
            >
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter inquiries by status">
                    {filters.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            aria-pressed={filter === item.value}
                            onClick={() => changeFilter(item.value)}
                            className={cn(
                                "min-h-10 rounded-lg border px-3.5 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a33d]",
                                filter === item.value
                                    ? "border-[#370a06] bg-[#370a06] font-semibold text-[#fffdf8]"
                                    : "border-[#c7ad78]/50 bg-transparent text-[#5c4630] hover:border-[#370a06] hover:bg-[#f7f2e8]",
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
                <p className="shrink-0 text-sm text-[#6b5b4b]" aria-live="polite">
                    <span className="font-semibold text-[#370a06]">{total}</span> {total === 1 ? "inquiry" : "inquiries"}
                    {filter !== "all" && <span> · {filters.find((item) => item.value === filter)?.label}</span>}
                </p>
            </section>

            <section aria-label="Inquiry list" aria-busy={loading}>
                {loading ? (
                    <InquirySkeleton />
                ) : loadError ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center" role="alert">
                        <p className="font-semibold text-red-900">Unable to load the inbox</p>
                        <p className="mt-2 text-sm text-red-800">{loadError}</p>
                        <Button onClick={() => void loadInquiries()} className={cn("mt-5", primaryBtn)}>
                            Try again
                        </Button>
                    </div>
                ) : inquiries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#c7ad78]/60 bg-[#fffdf8] px-6 py-16 text-center">
                        <Inbox className="mx-auto h-9 w-9 text-[#9a825d]" aria-hidden="true" />
                        <h3 className="mt-4 font-display text-2xl">No inquiries found</h3>
                        <p className="mt-2 text-sm text-[#6b5b4b]">
                            {filter === "all" ? "New contact messages will appear here." : `There are no ${filter.replace("_", " ")} inquiries.`}
                        </p>
                    </div>
                ) : (
                    <ul className="space-y-4">
                        {inquiries.map((inquiry) => (
                            <li
                                key={inquiry.id}
                                className="min-w-0 rounded-xl border border-[#c7ad78]/35 bg-[#fffdf8] p-4 shadow-sm transition-colors hover:border-[#c7ad78]/70 sm:p-6"
                            >
                                <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="break-words font-display text-xl font-medium">{inquiry.name}</h3>
                                            <span className="rounded-full bg-[#f1e8d8] px-2.5 py-1 text-xs font-medium text-[#5c4630]">
                                                {subjectLabels[inquiry.subject] ?? inquiry.subject}
                                            </span>
                                            <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", statusStyles[inquiry.status])}>
                                                {filters.find((item) => item.value === inquiry.status)?.label ?? inquiry.status.replace("_", " ")}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-xs text-[#8b7b68]">
                                            Received {formatCreatedAt(inquiry.created_at)} <span aria-hidden="true">·</span> #{inquiry.id}
                                        </p>
                                    </div>
                                    <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                                        <select
                                            aria-label={`Update status for inquiry from ${inquiry.name}`}
                                            value={inquiry.status}
                                            disabled={updatingId === inquiry.id || deletingId === inquiry.id}
                                            onChange={(event) => void updateStatus(inquiry, event.target.value as InquiryStatus)}
                                            className="h-10 min-w-0 flex-1 rounded-lg border border-[#c7ad78]/70 bg-white px-3 text-sm text-[#370a06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e8a33d] disabled:opacity-60 sm:w-36 sm:flex-none"
                                        >
                                            {filters.filter((item) => item.value !== "all").map((item) => (
                                                <option key={item.value} value={item.value}>{item.label}</option>
                                            ))}
                                        </select>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Delete inquiry from ${inquiry.name}`}
                                            disabled={deletingId === inquiry.id || updatingId === inquiry.id}
                                            onClick={() => void deleteInquiry(inquiry)}
                                            className="shrink-0 text-red-700 hover:bg-red-50 hover:text-red-800 focus-visible:ring-red-500"
                                        >
                                            {deletingId === inquiry.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#c7ad78]/25 pt-4 text-sm">
                                    <a
                                        href={`mailto:${inquiry.email}`}
                                        className="inline-flex min-w-0 items-center gap-2 break-all text-[#704d1a] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a33d]"
                                    >
                                        <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        {inquiry.email}
                                    </a>
                                    {inquiry.phone && (
                                        <a
                                            href={`tel:${inquiry.phone}`}
                                            className="inline-flex items-center gap-2 text-[#704d1a] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a33d]"
                                        >
                                            <Phone className="h-4 w-4" aria-hidden="true" />
                                            {inquiry.phone}
                                        </a>
                                    )}
                                </div>
                                <p className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-[#f7f2e8] p-4 text-sm leading-6 text-[#3d3024]">
                                    {inquiry.message}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {!loading && !loadError && lastPage > 1 && (
                <nav
                    className="flex flex-col items-center justify-between gap-3 rounded-xl border border-[#c7ad78]/35 bg-[#fffdf8] p-3 sm:flex-row sm:p-4"
                    aria-label="Inquiry pagination"
                >
                    <Button
                        variant="outline"
                        className="w-full border-[#c7ad78]/60 text-[#370a06] hover:bg-[#f7f2e8] sm:w-auto"
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={page <= 1}
                    >
                        <ChevronLeft className="mr-1 h-4 w-4" />
                        Previous
                    </Button>
                    <span className="text-sm text-[#6b5b4b]">Page {page} of {lastPage}</span>
                    <Button
                        variant="outline"
                        className="w-full border-[#c7ad78]/60 text-[#370a06] hover:bg-[#f7f2e8] sm:w-auto"
                        onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
                        disabled={page >= lastPage}
                    >
                        Next
                        <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                </nav>
            )}
        </div>
    )
}
