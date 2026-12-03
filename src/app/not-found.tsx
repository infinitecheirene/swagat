import Link from "next/link"
import { Home, Search, TriangleAlert } from "lucide-react"

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#170503] px-4 pb-16 pt-28 text-white sm:pt-32">
      <section
        role="alert"
        aria-labelledby="not-found-title"
        className="w-full max-w-md overflow-hidden rounded-xl border border-white/10 bg-[#1D1B14]"
      >
        <div className="h-1 bg-gradient-to-r from-[#E8A33D]/0 via-[#E8A33D] to-[#E8A33D]/0" aria-hidden="true" />
        <div className="px-6 py-9 text-center sm:px-10 sm:py-11">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#E8A33D]/30 bg-[#E8A33D]/10 text-[#E8A33D]">
            <TriangleAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#E8A33D]">404 · Page not found</p>
          <h1 id="not-found-title" className="mt-2 font-display text-3xl font-medium text-[#f1e9db]">
            This page isn’t here
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-white/60">
            The link may be out of date, or the page may have moved. Head home or browse the menu instead.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#E8A33D] px-6 font-semibold text-[#14130F] transition-colors hover:bg-[#F2B658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Go home
            </Link>
            <Link
              href="/menu"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/20 px-6 font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Browse menu
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
