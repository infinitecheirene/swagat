"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Eye, Inbox, Loader2, Mail, Phone, RefreshCw, Send, Trash2, X } from "lucide-react"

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
import { toast } from "@/hooks/use-toast"
import { fetchApi } from "@/lib/api"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"

type InquiryStatus = "new" | "replied"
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
const outlineBtn = "border-[#c7ad78]/60 bg-[#fffdf8] text-[#370a06] hover:bg-[#f7f2e8]"
const focusRing =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a33d]"

const filters: { value: InquiryFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "new", label: "New" },
    { value: "replied", label: "Replied" },
]

const statusLabels: Record<InquiryStatus, string> = {
    new: "New",
    replied: "Replied",
}

const subjectLabels: Record<string, string> = {
    reservation: "Reservation",
    "private-event": "Private event",
    banquet: "Banquet",
    general: "General enquiry",
}

const statusStyles: Record<InquiryStatus, string> = {
    new: "border-amber-300 bg-amber-50 text-amber-900",
    replied: "border-emerald-300 bg-emerald-50 text-emerald-900",
}

function replyTemplate(inquiry: Inquiry) {
    const templates: Record<string, string> = {
        reservation: `Hi ${inquiry.name},\n\nThank you for reaching out about a reservation at Swagat at Rada. Please reply with your preferred date, time, and number of guests so we can assist you.\n\nWarm regards,\nSwagat at Rada`,
        "private-event": `Hi ${inquiry.name},\n\nThank you for considering Swagat at Rada for your private event. Please share your preferred event date, estimated number of guests, and any special requirements so our team can help with the arrangements.\n\nWarm regards,\nSwagat at Rada`,
        banquet: `Hi ${inquiry.name},\n\nThank you for your banquet inquiry. Please let us know your preferred date, estimated number of guests, and any menu or event requirements, and our team will be happy to assist.\n\nWarm regards,\nSwagat at Rada`,
        general: `Hi ${inquiry.name},\n\nThank you for contacting Swagat at Rada. We appreciate your message and will be happy to help. Please reply with any additional details that may help us assist you.\n\nWarm regards,\nSwagat at Rada`,
    }

    return templates[inquiry.subject] ?? templates.general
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

function SubjectPill({ subject }: { subject: string }) {
    return (
        <span className="inline-block whitespace-nowrap rounded-full bg-[#f1e8d8] px-2.5 py-1 text-xs font-medium text-[#5c4630]">
            {subjectLabels[subject] ?? subject}
        </span>
    )
}

function InquirySkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading inquiries">
            {/* Cards: mobile and tablet */}
            <ul className="space-y-3 lg:hidden">
                {[0, 1, 2].map((item) => (
                    <li key={item} className="animate-pulse rounded-2xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4 sm:p-5">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-[#c7ad78]/25" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-2/5 rounded bg-[#c7ad78]/25" />
                                <div className="h-3 w-1/3 rounded bg-[#c7ad78]/20" />
                            </div>
                            <div className="h-8 w-20 rounded-full bg-[#c7ad78]/20" />
                        </div>
                        <div className="mt-4 space-y-2 rounded-xl bg-[#f7f2e8] p-4">
                            <div className="h-4 w-full rounded bg-[#c7ad78]/20" />
                            <div className="h-4 w-3/4 rounded bg-[#c7ad78]/20" />
                        </div>
                    </li>
                ))}
            </ul>

            {/* Table: laptop and desktop */}
            <div className="hidden overflow-hidden rounded-2xl border border-[#c7ad78]/35 bg-[#fffdf8] lg:block">
                <div className="h-11 border-b border-[#c7ad78]/25 bg-[#f7f2e8]/70" />
                {[0, 1, 2, 3, 4].map((row) => (
                    <div
                        key={row}
                        className="flex animate-pulse items-center gap-8 border-b border-[#c7ad78]/20 px-5 py-4 last:border-b-0"
                    >
                        <div className="flex flex-1 items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-[#c7ad78]/25" />
                            <div className="space-y-2">
                                <div className="h-4 w-32 rounded bg-[#c7ad78]/25" />
                                <div className="h-3 w-44 rounded bg-[#c7ad78]/20" />
                            </div>
                        </div>
                        <div className="h-6 w-24 rounded-full bg-[#c7ad78]/20" />
                        <div className="h-4 w-28 rounded bg-[#c7ad78]/20" />
                        <div className="h-8 w-20 rounded-full bg-[#c7ad78]/20" />
                        <div className="h-9 w-28 rounded-lg bg-[#c7ad78]/20" />
                    </div>
                ))}
            </div>
        </div>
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
    const [deleteTarget, setDeleteTarget] = useState<Inquiry | null>(null)
    const [viewTarget, setViewTarget] = useState<Inquiry | null>(null)
    const [replyTarget, setReplyTarget] = useState<Inquiry | null>(null)
    const [replyAnswer, setReplyAnswer] = useState("")
    const [sendingReplyId, setSendingReplyId] = useState<number | null>(null)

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

    async function confirmDelete() {
        const inquiry = deleteTarget
        if (!token || !inquiry || deletingId !== null) return
        setDeletingId(inquiry.id)

        try {
            await fetchApi(`/api/inquiries/${inquiry.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            })
            setDeleteTarget(null)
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

    function openReply(inquiry: Inquiry) {
        setReplyTarget(inquiry)
        setReplyAnswer(replyTemplate(inquiry))
    }

    function closeReply() {
        if (sendingReplyId !== null) return
        setReplyTarget(null)
        setReplyAnswer("")
    }

    async function sendReply() {
        const inquiry = replyTarget
        const answer = replyAnswer.trim()
        if (!token || !inquiry || !answer || sendingReplyId !== null) return

        setSendingReplyId(inquiry.id)
        try {
            await fetchApi(`/api/inquiries/${inquiry.id}/reply`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ answer }),
            })
            setReplyTarget(null)
            setReplyAnswer("")
            await loadInquiries()
            toast.success("Reply sent", { description: `Your response was emailed to ${inquiry.email}.` })
        } catch (error) {
            // The modal stays open so the written reply isn't lost.
            const message = getUserFriendlyErrorMessage(error, "Unable to send the reply. Please try again.")
            toast.error("Couldn’t send reply", { description: message })
        } finally {
            setSendingReplyId(null)
        }
    }

    function changeFilter(value: InquiryFilter) {
        setFilter(value)
        setPage(1)
    }

    const isSending = sendingReplyId !== null
    const isDeleting = deletingId !== null

    /* Controls shared by the card and table layouts */
    const renderStatusSelect = (inquiry: Inquiry) => (
        <select
            aria-label={`Update status for inquiry from ${inquiry.name}`}
            value={inquiry.status}
            disabled={updatingId === inquiry.id || deletingId === inquiry.id || sendingReplyId === inquiry.id}
            onChange={(event) => void updateStatus(inquiry, event.target.value as InquiryStatus)}
            className={cn(
                focusRing,
                "h-8 cursor-pointer rounded-full border px-3 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-60",
                statusStyles[inquiry.status],
            )}
        >
            {filters.filter((item) => item.value !== "all").map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
            ))}
        </select>
    )

    const renderViewButton = (inquiry: Inquiry, labeled = false) => (
        <Button
            type="button"
            variant="outline"
            size={labeled ? "default" : "icon"}
            aria-label={`View full inquiry from ${inquiry.name}`}
            title="View inquiry"
            onClick={() => setViewTarget(inquiry)}
            className={cn("shrink-0", outlineBtn, labeled ? "h-10 flex-1 sm:flex-none" : "h-9 w-9")}
        >
            <Eye className={cn("h-4 w-4", labeled && "mr-2")} />
            {labeled && "View"}
        </Button>
    )

    const renderReplyButton = (inquiry: Inquiry, labeled = false) => (
        <Button
            type="button"
            variant="outline"
            size={labeled ? "default" : "icon"}
            aria-label={`${inquiry.status === "replied" ? "Reply again to" : "Reply to"} ${inquiry.name}`}
            title={inquiry.status === "replied" ? "Reply again" : "Reply"}
            disabled={deletingId === inquiry.id || updatingId === inquiry.id || isSending}
            onClick={() => openReply(inquiry)}
            className={cn("shrink-0", outlineBtn, labeled ? "h-10 flex-1 sm:flex-none" : "h-9 w-9")}
        >
            <Mail className={cn("h-4 w-4", labeled && "mr-2")} />
            {labeled && (inquiry.status === "replied" ? "Reply again" : "Reply")}
        </Button>
    )

    const renderDeleteButton = (inquiry: Inquiry) => (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete inquiry from ${inquiry.name}`}
            title="Delete inquiry"
            disabled={deletingId === inquiry.id || updatingId === inquiry.id || sendingReplyId === inquiry.id}
            onClick={() => setDeleteTarget(inquiry)}
            className="h-9 w-9 shrink-0 text-red-700 hover:bg-red-50 hover:text-red-800 focus-visible:ring-red-500"
        >
            {deletingId === inquiry.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
    )

    return (
        <div className="mx-auto w-full max-w-7xl space-y-5 text-[#370a06]">
            {/* Toolbar */}
            <section
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                aria-label="Inquiry filters"
            >
                <div
                    className="inline-flex w-full rounded-xl bg-[#f1e8d8]/70 p-1 sm:w-auto"
                    role="group"
                    aria-label="Filter inquiries by status"
                >
                    {filters.map((item) => (
                        <button
                            key={item.value}
                            type="button"
                            aria-pressed={filter === item.value}
                            onClick={() => changeFilter(item.value)}
                            className={cn(
                                focusRing,
                                "min-h-9 flex-1 rounded-lg px-4 text-sm transition-colors sm:flex-none",
                                filter === item.value
                                    ? "bg-[#370a06] font-semibold text-[#fffdf8] shadow-sm"
                                    : "text-[#5c4630] hover:bg-[#fffdf8]/70",
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="text-sm text-[#6b5b4b]" aria-live="polite">
                        {total} {total === 1 ? "inquiry" : "inquiries"}
                    </span>
                    <Button
                        variant="outline"
                        onClick={() => void loadInquiries()}
                        disabled={loading}
                        aria-label="Refresh inquiries"
                        className={cn("h-10 shrink-0", outlineBtn)}
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin sm:mr-2" /> : <RefreshCw className="h-4 w-4 sm:mr-2" />}
                        <span className="hidden sm:inline">Refresh</span>
                    </Button>
                </div>
            </section>

            <section aria-label="Inquiry list" aria-busy={loading}>
                {loading ? (
                    <InquirySkeleton />
                ) : loadError ? (
                    <div className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center" role="alert">
                        <p className="font-semibold text-red-900">Unable to load the inbox</p>
                        <p className="mt-2 text-sm text-red-800">{loadError}</p>
                        <Button onClick={() => void loadInquiries()} className={cn("mt-5", primaryBtn)}>
                            Try again
                        </Button>
                    </div>
                ) : inquiries.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#c7ad78]/60 bg-[#fffdf8] px-6 py-16 text-center">
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f1e8d8]">
                            <Inbox className="h-6 w-6 text-[#704d1a]" aria-hidden="true" />
                        </span>
                        <h3 className="mt-4 font-display text-2xl">No inquiries found</h3>
                        <p className="mt-2 text-sm text-[#6b5b4b]">
                            {filter === "all" ? "New contact messages will appear here." : `There are no ${filter} inquiries.`}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* CARD LAYOUT: mobile and tablet */}
                        <ul className="space-y-3 lg:hidden">
                            {inquiries.map((inquiry) => (
                                <li
                                    key={inquiry.id}
                                    className="min-w-0 rounded-2xl border border-[#c7ad78]/35 bg-[#fffdf8] p-4 shadow-sm sm:p-5"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="min-w-0 flex-1">
                                            <h3
                                                className={cn(
                                                    "break-words font-display text-lg leading-tight",
                                                    inquiry.status === "new" ? "font-semibold" : "font-medium",
                                                )}
                                            >
                                                {inquiry.name}
                                            </h3>
                                            <p className="mt-0.5 text-xs text-[#8b7b68]">
                                                {formatCreatedAt(inquiry.created_at)} <span aria-hidden="true">·</span> #{inquiry.id}
                                            </p>
                                        </div>
                                        <div className="shrink-0">{renderStatusSelect(inquiry)}</div>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                                        <SubjectPill subject={inquiry.subject} />
                                        <a
                                            href={`mailto:${inquiry.email}`}
                                            className={cn(focusRing, "inline-flex min-w-0 items-center gap-1.5 break-all text-[#704d1a] hover:underline")}
                                        >
                                            <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            {inquiry.email}
                                        </a>
                                        {inquiry.phone && (
                                            <a
                                                href={`tel:${inquiry.phone}`}
                                                className={cn(focusRing, "inline-flex items-center gap-1.5 text-[#704d1a] hover:underline")}
                                            >
                                                <Phone className="h-4 w-4" aria-hidden="true" />
                                                {inquiry.phone}
                                            </a>
                                        )}
                                    </div>

                                    <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words rounded-xl bg-[#f7f2e8] p-3.5 text-sm leading-6 text-[#3d3024]">
                                        {inquiry.message}
                                    </p>

                                    <div className="mt-3 flex items-center gap-2 border-t border-[#c7ad78]/25 pt-3">
                                        {renderViewButton(inquiry, true)}
                                        {renderReplyButton(inquiry, true)}
                                        <div className="ml-auto">{renderDeleteButton(inquiry)}</div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        {/* TABLE LAYOUT: laptop and desktop */}
                        <div className="hidden overflow-x-auto rounded-2xl border border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm lg:block">
                            <table className="w-full min-w-[48rem] text-left text-sm">
                                <thead className="border-b border-[#c7ad78]/30 bg-[#f7f2e8]/70 text-xs font-medium text-[#8b7b68]">
                                    <tr>
                                        <th scope="col" className="px-5 py-3">Sender</th>
                                        <th scope="col" className="px-5 py-3">Subject</th>
                                        <th scope="col" className="px-5 py-3">Received</th>
                                        <th scope="col" className="px-5 py-3">Status</th>
                                        <th scope="col" className="px-5 py-3 text-right">
                                            <span className="sr-only">Actions</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#c7ad78]/20">
                                    {inquiries.map((inquiry) => (
                                        <tr key={inquiry.id} className="transition-colors hover:bg-[#f7f2e8]/50">
                                            <td className="px-5 py-3.5">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="min-w-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewTarget(inquiry)}
                                                            className={cn(
                                                                focusRing,
                                                                "block max-w-[18rem] truncate rounded text-left font-display text-base hover:underline",
                                                                inquiry.status === "new" ? "font-semibold" : "font-medium",
                                                            )}
                                                            title={inquiry.name}
                                                        >
                                                            {inquiry.name}
                                                        </button>
                                                        <a
                                                            href={`mailto:${inquiry.email}`}
                                                            className={cn(focusRing, "block max-w-[18rem] truncate text-xs text-[#704d1a] hover:underline")}
                                                            title={inquiry.email}
                                                        >
                                                            {inquiry.email}
                                                        </a>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <SubjectPill subject={inquiry.subject} />
                                            </td>
                                            <td className="whitespace-nowrap px-5 py-3.5">
                                                <p className="text-sm text-[#3d3024]">{formatCreatedAt(inquiry.created_at)}</p>
                                                <p className="text-xs text-[#8b7b68]">#{inquiry.id}</p>
                                            </td>
                                            <td className="px-5 py-3.5">{renderStatusSelect(inquiry)}</td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                    {renderViewButton(inquiry)}
                                                    {renderReplyButton(inquiry)}
                                                    {renderDeleteButton(inquiry)}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </section>

            {!loading && !loadError && lastPage > 1 && (
                <nav
                    className="flex items-center justify-between gap-3"
                    aria-label="Inquiry pagination"
                >
                    <Button
                        variant="outline"
                        className={cn("h-10", outlineBtn)}
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={page <= 1}
                    >
                        <ChevronLeft className="mr-1 h-4 w-4" />
                        Previous
                    </Button>
                    <span className="text-sm text-[#6b5b4b]">Page {page} of {lastPage}</span>
                    <Button
                        variant="outline"
                        className={cn("h-10", outlineBtn)}
                        onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
                        disabled={page >= lastPage}
                    >
                        Next
                        <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                </nav>
            )}

            {/* Full inquiry details */}
            <Dialog open={viewTarget !== null} onOpenChange={(open) => !open && setViewTarget(null)}>
                <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] overflow-y-auto border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] sm:max-w-2xl">
                    {viewTarget && (
                        <>
                            <DialogHeader>
                                <div className="flex items-center gap-3 pr-6">
                                    <div className="min-w-0 text-left">
                                        <DialogTitle className="break-words font-display text-2xl font-medium leading-tight">
                                            {viewTarget.name}
                                        </DialogTitle>
                                        <DialogDescription className="mt-0.5 text-[#6b5b4b]">
                                            Inquiry #{viewTarget.id} · received {formatCreatedAt(viewTarget.created_at)}
                                        </DialogDescription>
                                    </div>
                                </div>
                            </DialogHeader>

                            <dl className="grid gap-x-6 gap-y-4 rounded-xl border border-[#c7ad78]/25 bg-[#f7f2e8]/60 p-4 sm:grid-cols-2">
                                <div className="min-w-0">
                                    <dt className="text-xs text-[#8b7b68]">Email</dt>
                                    <dd className="mt-1 break-all text-sm">
                                        <a href={`mailto:${viewTarget.email}`} className={cn(focusRing, "text-[#704d1a] hover:underline")}>
                                            {viewTarget.email}
                                        </a>
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="text-xs text-[#8b7b68]">Phone</dt>
                                    <dd className="mt-1 break-words text-sm">
                                        {viewTarget.phone ? (
                                            <a href={`tel:${viewTarget.phone}`} className={cn(focusRing, "text-[#704d1a] hover:underline")}>
                                                {viewTarget.phone}
                                            </a>
                                        ) : (
                                            <span className="text-[#8b7b68]">Not provided</span>
                                        )}
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="text-xs text-[#8b7b68]">Subject</dt>
                                    <dd className="mt-1">
                                        <SubjectPill subject={viewTarget.subject} />
                                    </dd>
                                </div>
                                <div className="min-w-0">
                                    <dt className="text-xs text-[#8b7b68]">Status</dt>
                                    <dd className="mt-1">
                                        <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-medium", statusStyles[viewTarget.status])}>
                                            {statusLabels[viewTarget.status]}
                                        </span>
                                    </dd>
                                </div>
                            </dl>

                            <section aria-labelledby="inquiry-full-message" className="min-w-0">
                                <h3 id="inquiry-full-message" className="mb-2 text-sm font-semibold text-[#370a06]">
                                    Message
                                </h3>
                                <div className="min-h-24 whitespace-pre-wrap break-words rounded-xl bg-[#f7f2e8] p-4 text-sm leading-6 text-[#3d3024]">
                                    {viewTarget.message}
                                </div>
                            </section>

                            <DialogFooter className="gap-2">
                                <Button type="button" variant="outline" onClick={() => setViewTarget(null)} className={outlineBtn}>
                                    Close
                                </Button>
                                <Button
                                    type="button"
                                    onClick={() => {
                                        setViewTarget(null)
                                        openReply(viewTarget)
                                    }}
                                    className={primaryBtn}
                                >
                                    <Mail className="mr-2 h-4 w-4" />
                                    {viewTarget.status === "replied" ? "Reply again" : "Reply"}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Reply modal */}
            <Dialog open={replyTarget !== null} onOpenChange={(open) => !open && closeReply()}>
                <DialogContent className="max-h-[90dvh] overflow-y-auto border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] sm:max-w-xl">
                    {replyTarget && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="break-words font-display text-2xl font-medium">
                                    Reply to {replyTarget.name}
                                </DialogTitle>
                                <DialogDescription className="break-all text-[#6b5b4b]">
                                    Your reply will be emailed to {replyTarget.email}.
                                </DialogDescription>
                            </DialogHeader>

                            <div>
                                <p className="mb-1.5 text-xs text-[#8b7b68]">
                                    {subjectLabels[replyTarget.subject] ?? replyTarget.subject} · received{" "}
                                    {formatCreatedAt(replyTarget.created_at)}
                                </p>
                                <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[#f7f2e8] p-3 text-sm leading-6 text-[#3d3024]">
                                    {replyTarget.message}
                                </p>
                            </div>

                            <div>
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <label htmlFor="inquiry-reply" className="text-sm font-semibold text-[#370a06]">
                                        Reply message
                                    </label>
                                    <button
                                        type="button"
                                        disabled={isSending}
                                        onClick={() => setReplyAnswer(replyTemplate(replyTarget))}
                                        className="text-xs font-medium text-[#704d1a] underline underline-offset-2 hover:text-[#370a06] disabled:opacity-60"
                                    >
                                        Use subject template
                                    </button>
                                </div>
                                <textarea
                                    id="inquiry-reply"
                                    value={replyAnswer}
                                    onChange={(event) => setReplyAnswer(event.target.value)}
                                    maxLength={5000}
                                    rows={9}
                                    disabled={isSending}
                                    placeholder="Write a reply or start with the subject template above."
                                    className={cn(
                                        focusRing,
                                        "w-full resize-y rounded-xl border border-[#c7ad78]/60 bg-white px-3 py-2 text-sm leading-6 text-[#3d3024] disabled:opacity-60",
                                    )}
                                />
                            </div>

                            <DialogFooter className="gap-2">
                                <Button type="button" variant="outline" disabled={isSending} onClick={closeReply} className={outlineBtn}>
                                    <X className="mr-2 h-4 w-4" />
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    disabled={!replyAnswer.trim() || isSending}
                                    onClick={() => void sendReply()}
                                    className={primaryBtn}
                                >
                                    {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                                    {isSending ? "Sending..." : "Send reply"}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}>
                <AlertDialogContent className="border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06]">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-display text-2xl font-medium">Delete this inquiry?</AlertDialogTitle>
                        <AlertDialogDescription className="break-words text-[#6b5b4b]">
                            {deleteTarget
                                ? `The ${(subjectLabels[deleteTarget.subject] ?? deleteTarget.subject).toLowerCase()} inquiry from ${deleteTarget.name} will be permanently deleted. This can’t be undone.`
                                : ""}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting} className={outlineBtn}>
                            Keep inquiry
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isDeleting}
                            onClick={(event) => {
                                // Keep the dialog open while the request runs; it closes itself on success.
                                event.preventDefault()
                                void confirmDelete()
                            }}
                            className="bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-500"
                        >
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isDeleting ? "Deleting..." : "Delete inquiry"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}