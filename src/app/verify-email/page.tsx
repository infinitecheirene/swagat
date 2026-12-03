"use client"

import { Suspense, useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2, Loader2, MailWarning } from "lucide-react"

type Status = "loading" | "success" | "error"

const REDIRECT_SECONDS = 5

const primaryLink =
  "inline-flex h-12 w-full items-center justify-center bg-[#ff9900] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#120302] transition hover:bg-[#f3e8d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#370a06] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f3e8d6]"
const secondaryLink =
  "inline-flex h-12 w-full items-center justify-center border border-[#370a06]/30 px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#370a06] transition hover:border-[#370a06] hover:bg-[#370a06] hover:text-[#f3e8d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#370a06] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f3e8d6]"

function Shell({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#120302] px-5 py-24 text-[#370a06]">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-cover bg-center opacity-25"
        style={{ backgroundImage: "url('/hero-banner.png')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-b from-[#120302]/70 via-[#120302]/85 to-[#120302]"
      />

      <section className="w-full max-w-md border border-[#c7ad78]/40 bg-[#f3e8d6] shadow-2xl">
        <header className="border-b border-[#370a06]/10 px-8 py-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#9b552d]">
            Swagat at Rada
          </p>
        </header>
        <div className="px-8 pb-9 pt-8 text-center sm:px-10">{children}</div>
      </section>
    </main>
  )
}

function Message({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <div role="status" aria-live="polite">
      <div className="mx-auto flex h-16 w-16 items-center justify-center border border-[#370a06]/15 bg-[#fffdf8]">
        {icon}
      </div>
      <h1 className="font-display mt-6 text-3xl uppercase leading-tight text-[#370a06] sm:text-4xl">
        {title}
      </h1>
      <div className="mt-3 space-y-2 text-sm leading-7 text-[#2a0d09]/75">{children}</div>
    </div>
  )
}

function VerifyEmailContent() {
  const [status, setStatus] = useState<Status>("loading")
  const [message, setMessage] = useState("")
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS)

  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get("token")

  // A verification token can only be used once, and React Strict Mode runs
  // effects twice in development, so make sure we only call the API once.
  const requestedToken = useRef<string | null>(null)

  useEffect(() => {
    if (!token) {
      setStatus("error")
      setMessage("This link is missing its verification code. Open the link from your email again.")
      return
    }
    if (requestedToken.current === token) return
    requestedToken.current = token

    const verifyEmail = async () => {
      try {
        const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
        const data = await response.json()

        if (data.success) {
          setStatus("success")
          setMessage(data.message || "Your email address is verified.")
        } else {
          setStatus("error")
          setMessage(data.message || "We couldn’t verify your email. The link may have expired.")
        }
      } catch {
        setStatus("error")
        setMessage("We couldn’t reach the server. Check your connection and try the link again.")
      }
    }

    void verifyEmail()
  }, [token])

  // Countdown, then send the customer to log in
  useEffect(() => {
    if (status !== "success") return

    if (secondsLeft <= 0) {
      router.push("/login")
      return
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [status, secondsLeft, router])

  return (
    <Shell>
      {status === "loading" && (
        <Message
          icon={<Loader2 className="h-8 w-8 animate-spin text-[#9b552d]" aria-hidden="true" />}
          title="Verifying"
        >
          <p>Checking your email link. This only takes a moment.</p>
        </Message>
      )}

      {status === "success" && (
        <>
          <Message
            icon={<CheckCircle2 className="h-8 w-8 text-[#4d6b3a]" aria-hidden="true" />}
            title="Email verified"
          >
            <p>{message}</p>
            <p className="text-xs text-[#2a0d09]/55">
              Taking you to log in in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}.
            </p>
          </Message>
          <div className="mt-8">
            <Link href="/login" className={primaryLink}>
              Log in now
            </Link>
          </div>
        </>
      )}

      {status === "error" && (
        <>
          <Message
            icon={<MailWarning className="h-8 w-8 text-[#9b2c1f]" aria-hidden="true" />}
            title="Couldn’t verify"
          >
            <p>{message}</p>
          </Message>
          <div className="mt-8 flex flex-col gap-3">
            <Link href="/register" className={primaryLink}>
              Register again
            </Link>
            <Link href="/login" className={secondaryLink}>
              Go to log in
            </Link>
          </div>
        </>
      )}
    </Shell>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <Shell>
          <Message
            icon={<Loader2 className="h-8 w-8 animate-spin text-[#9b552d]" aria-hidden="true" />}
            title="Loading"
          >
            <p>Getting things ready.</p>
          </Message>
        </Shell>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  )
}