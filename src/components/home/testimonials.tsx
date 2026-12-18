"use client"

import { useEffect, useMemo, useState } from "react"
import { Quote, Star, Sparkles } from "lucide-react"

import { fetchApi } from "@/lib/api"
import { getUserFriendlyErrorMessage } from "@/lib/errors"

type Testimonial = {
    id: number
    client_name: string
    rating: number
    message: string
    status: "pending" | "approved" | "rejected"
    created_at: string
}

type TestimonialsResponse = {
    success: boolean
    data: Testimonial[]
}

function formatMonth(value: string) {
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? null
        : date.toLocaleDateString("en-PH", { month: "long", year: "numeric" })
}

function clampRating(value: number) {
    return Math.min(5, Math.max(0, Math.round(Number(value) || 0)))
}

function Rating({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
    const rating = clampRating(value)

    return (
        <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    aria-hidden="true"
                    className={`${className} ${star <= rating ? "fill-[#c7ad78] text-[#c7ad78]" : "text-white/15"}`}
                />
            ))}
        </span>
    )
}

function Initial({ name }: { name: string }) {
    return (
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c7ad78]/35 bg-[#c7ad78]/10 font-display text-lg text-[#e1c995]">
            {name.trim().charAt(0).toUpperCase() || "G"}
        </span>
    )
}

function Author({ name, date }: { name: string; date: string | null }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <Initial name={name} />
            <div className="min-w-0">
                <cite className="block truncate text-sm font-semibold not-italic text-white">{name}</cite>
                {date && <time className="mt-0.5 block text-xs text-white/45">{date}</time>}
            </div>
        </div>
    )
}

function TestimonialSkeleton() {
    return (
        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]" aria-label="Loading testimonials" aria-busy="true">
            <div className="min-h-[300px] animate-pulse rounded-3xl border border-white/10 bg-white/[0.035] p-8">
                <div className="h-4 w-28 rounded bg-white/10" />
                <div className="mt-10 space-y-3">
                    <div className="h-6 rounded bg-white/10" />
                    <div className="h-6 w-11/12 rounded bg-white/10" />
                    <div className="h-6 w-3/4 rounded bg-white/10" />
                </div>
                <div className="mt-12 h-11 w-40 rounded-full bg-white/10" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                {[0, 1].map((item) => (
                    <div key={item} className="min-h-32 animate-pulse rounded-3xl border border-white/10 bg-white/[0.035] p-6">
                        <div className="h-4 w-24 rounded bg-white/10" />
                        <div className="mt-5 h-4 rounded bg-white/10" />
                        <div className="mt-2 h-4 w-4/5 rounded bg-white/10" />
                        <div className="mt-6 h-9 w-32 rounded-full bg-white/10" />
                    </div>
                ))}
            </div>
        </div>
    )
}

export default function Testimonials() {
    const [testimonials, setTestimonials] = useState<Testimonial[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const controller = new AbortController()

        async function loadTestimonials() {
            try {
                const response = await fetchApi<TestimonialsResponse>("/api/testimonials", { signal: controller.signal })
                if (!response.success || !Array.isArray(response.data)) {
                    throw new Error("The testimonials service returned invalid data.")
                }
                setTestimonials(response.data.filter((testimonial) => testimonial.status === "approved"))
            } catch (caught) {
                if (controller.signal.aborted) return
                setError(getUserFriendlyErrorMessage(caught, "Unable to load testimonials right now."))
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        void loadTestimonials()
        return () => controller.abort()
    }, [])

    const { featured, others, average } = useMemo(() => {
        if (testimonials.length === 0) return { featured: null, others: [] as Testimonial[], average: 0 }

        const top = testimonials.reduce((best, current) => {
            if (clampRating(current.rating) !== clampRating(best.rating)) {
                return clampRating(current.rating) > clampRating(best.rating) ? current : best
            }
            return new Date(current.created_at).getTime() > new Date(best.created_at).getTime() ? current : best
        })
        const total = testimonials.reduce((sum, item) => sum + clampRating(item.rating), 0)

        return {
            featured: top,
            others: testimonials.filter((item) => item.id !== top.id),
            average: total / testimonials.length,
        }
    }, [testimonials])

    return (
        <section aria-labelledby="guest-testimonials-title" className="relative isolate overflow-hidden border-t border-[#c7ad78]/20 bg-[#160907] py-20 text-white md:py-28">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                <div className="absolute -right-40 -top-48 h-[28rem] w-[28rem] rounded-full bg-[#9b552d]/10 blur-3xl" />
                <div className="absolute -bottom-52 -left-40 h-[28rem] w-[28rem] rounded-full bg-[#c7ad78]/[0.07] blur-3xl" />
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.018)_1px,transparent_1px)] bg-[size:100%_72px] opacity-30" />
            </div>

            <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
                <header className="mb-12 grid gap-8 lg:mb-16 lg:grid-cols-[1fr_auto] lg:items-end">
                    <div className="max-w-3xl">
                        <h2 id="guest-testimonials-title" className="font-display text-[clamp(2rem,4vw,3.2rem)] font-light uppercase leading-[0.94] tracking-[0.02em]">
                            Swagat{" "}
                            <span className="italic text-[#ff9900]">experience</span>
                        </h2>
                        <p className="mt-6 max-w-lg text-sm leading-7 text-white/55 sm:text-base">
                            Every visit has a story. Here are a few kind words from guests who made Swagat part of theirs.
                        </p>
                    </div>

                    {!loading && !error && testimonials.length > 0 && (
                        <div className="flex w-fit items-center gap-5 rounded-2xl border border-[#c7ad78]/20 bg-white/[0.035] px-5 py-4 sm:px-6">
                            <div>
                                <p className="font-display text-4xl font-light leading-none text-[#e1c995] sm:text-5xl">
                                    {average.toFixed(1)}<span className="ml-1 text-xl text-white/40">/5</span>
                                </p>
                                <div className="mt-3"><Rating value={average} className="h-3.5 w-3.5" /></div>
                            </div>
                            <div className="h-12 w-px bg-white/10" />
                            <div>
                                <p className="text-sm font-semibold text-white">Loved by our guests</p>
                                <p className="mt-1 text-xs text-white/45">
                                    Based on {testimonials.length} {testimonials.length === 1 ? "review" : "reviews"}
                                </p>
                            </div>
                        </div>
                    )}
                </header>

                {loading ? (
                    <TestimonialSkeleton />
                ) : error ? (
                    <p role="alert" className="rounded-2xl border border-red-300/20 bg-red-950/30 px-5 py-4 text-sm text-red-200">{error}</p>
                ) : !featured ? (
                    <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.025] px-6 py-16 text-center">
                        <Quote className="mx-auto h-8 w-8 text-[#c7ad78]/60" aria-hidden="true" />
                        <p className="mt-4 font-display text-2xl font-light text-white">Your story could be next.</p>
                        <p className="mt-2 text-sm text-white/50">Guest testimonials will appear here soon.</p>
                    </div>
                ) : (
                    <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
                        <figure className="relative flex min-h-[340px] min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-[#c7ad78]/30 bg-gradient-to-br from-[#4a2117] via-[#2b100c] to-[#1b0b08] p-7 sm:p-9 lg:p-11">
                            <Quote aria-hidden="true" className="absolute right-7 top-7 h-20 w-20 text-[#c7ad78]/10 sm:right-10 sm:top-10 sm:h-28 sm:w-28" strokeWidth={1} />
                            <div className="relative">
                                <Rating value={featured.rating} />
                                <blockquote className="font-display mt-7 max-w-3xl whitespace-pre-wrap break-words text-xl font-light leading-relaxed text-white sm:text-2xl lg:text-[1.8rem] lg:leading-[1.5]">
                                    “{featured.message}”
                                </blockquote>
                            </div>
                            <figcaption className="relative mt-10 border-t border-white/10 pt-6">
                                <Author name={featured.client_name} date={formatMonth(featured.created_at)} />
                            </figcaption>
                        </figure>

                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
                            {others.length > 0 ? others.map((testimonial) => (
                                <figure key={testimonial.id} className="flex min-w-0 flex-col rounded-3xl border border-white/10 bg-white/[0.035] p-6 transition duration-300 hover:-translate-y-0.5 hover:border-[#c7ad78]/35 hover:bg-white/[0.055] sm:p-7">
                                    <div className="flex items-center justify-between gap-3">
                                        <Rating value={testimonial.rating} />
                                        <Quote aria-hidden="true" className="h-5 w-5 shrink-0 text-[#c7ad78]/45" />
                                    </div>
                                    <blockquote className="mt-5 flex-1 whitespace-pre-wrap break-words text-sm leading-7 text-white/75">
                                        “{testimonial.message}”
                                    </blockquote>
                                    <figcaption className="mt-6 border-t border-white/10 pt-5">
                                        <Author name={testimonial.client_name} date={formatMonth(testimonial.created_at)} />
                                    </figcaption>
                                </figure>
                            )) : (
                                <div className="flex min-h-40 flex-col justify-center rounded-3xl border border-white/10 bg-white/[0.025] p-7">
                                    <p className="font-display text-xl font-light text-white">More stories are on the way.</p>
                                    <p className="mt-2 text-sm leading-6 text-white/45">We look forward to welcoming you back to Swagat.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </section>
    )
}
