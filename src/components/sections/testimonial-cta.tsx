"use client"

import { useEffect, useState, type FormEvent } from "react"
import { CheckCircle, Send, Star } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { useAuthStore } from "@/store/authStore"

type TestimonialResponse = {
  message?: string
  error?: string
}

const fieldClass =
  "border-white/15 bg-black/20 text-white placeholder:text-white/40 focus-visible:ring-[#E8A33D]"

export default function TestimonialCta() {
  const user = useAuthStore((state) => state.user)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [rating, setRating] = useState(5)
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user?.name) setName((current) => current || user.name)
    if (user?.email) setEmail((current) => current || user.email)
  }, [user?.email, user?.name])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          client_name: name.trim(),
          client_email: email.trim(),
          rating,
          message: message.trim(),
        }),
      })

      const result = (await response.json().catch(() => null)) as TestimonialResponse | null
      if (!response.ok) {
        throw new Error(result?.message || result?.error || "Unable to submit your testimonial. Please try again.")
      }

      setSubmitted(true)
      setMessage("")
      toast.success("Thank you for sharing your experience.")
    } catch (submitError) {
      const friendlyMessage = getUserFriendlyErrorMessage(
        submitError,
        "Unable to submit your testimonial. Please try again.",
      )
      setError(friendlyMessage)
      toast.error("Couldn’t submit your testimonial", { description: friendlyMessage })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      aria-labelledby="testimonial-cta-title"
      className="mt-10 overflow-hidden rounded-2xl border border-[#c7ad78]/30 bg-[#1D1B14] shadow-xl"
    >
      <div className="grid gap-7 p-5 sm:p-7 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10 lg:p-9">
        <div className="flex flex-col justify-center">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#E8A33D]/30 bg-[#E8A33D]/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F2B658]">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Guest feedback
          </div>
          <h2 id="testimonial-cta-title" className="mt-4 font-display text-2xl font-medium text-[#f1e9db] sm:text-3xl">
            Enjoyed your Swagat experience?
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-white/65">
            Share a few words about your visit. Your feedback helps our team make every welcome even warmer.
          </p>
        </div>

        {submitted ? (
          <div className="flex flex-col justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-5 sm:p-6" role="status">
            <CheckCircle className="h-8 w-8 text-emerald-300" aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl font-medium text-[#f1e9db]">Thank you for sharing!</h3>
            <p className="mt-1 text-sm leading-6 text-white/65">
              We appreciate you taking the time to leave a testimonial. Our team will review it before it appears.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-5 w-fit border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
              onClick={() => setSubmitted(false)}
            >
              Share another
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" aria-busy={submitting}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="testimonial-name" className="text-sm font-medium text-[#f1e9db]">Your name</label>
                <Input
                  id="testimonial-name"
                  name="client_name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                  className={fieldClass}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="testimonial-email" className="text-sm font-medium text-[#f1e9db]">Email address</label>
                <Input
                  id="testimonial-email"
                  name="client_email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  required
                  className={fieldClass}
                />
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-medium text-[#f1e9db]">Your rating</legend>
              <div className="flex gap-1" role="group" aria-label="Choose a rating from 1 to 5 stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                    aria-pressed={rating === star}
                    onClick={() => setRating(star)}
                    className="rounded p-1 text-[#E8A33D] transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B658]"
                  >
                    <Star className={`h-6 w-6 ${star <= rating ? "fill-current" : "fill-transparent text-white/30"}`} />
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="testimonial-message" className="text-sm font-medium text-[#f1e9db]">Your testimonial</label>
                <span className="text-xs tabular-nums text-white/45">{message.length}/500</span>
              </div>
              <Textarea
                id="testimonial-message"
                name="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={500}
                rows={4}
                required
                placeholder="What did you enjoy about your visit?"
                className={`${fieldClass} min-h-28 resize-y`}
              />
            </div>

            {error && <p className="text-sm text-red-200" role="alert">{error}</p>}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#E8A33D] font-semibold text-[#14130F] hover:bg-[#F2B658] sm:w-auto"
              >
                <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                {submitting ? "Sending..." : "Share your testimonial"}
              </Button>
              <p className="text-xs text-white/45">Your name and review will be shared with our team.</p>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
