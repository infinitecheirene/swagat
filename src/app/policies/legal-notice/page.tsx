import Link from "next/link"
import type { ReactNode } from "react"

export function PolicyLayout({
  title,
  lastUpdated,
  children,
}: {
  title: string
  lastUpdated?: string
  children: ReactNode
}) {
  return (
    <main className="min-h-[60vh] bg-[#f7f2e8] px-4 py-10 text-[#370a06] sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[#7a6350]">
          <Link href="/" className="transition-colors hover:text-[#370a06] hover:underline">
            Home
          </Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span>Policies</span>
        </nav>

        <header className="border-b border-[#c7ad78]/40 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8a6c38]">Swagat at Rada</p>
          <h1 className="mt-2 font-display text-3xl font-medium sm:text-4xl">{title}</h1>
          {lastUpdated && <p className="mt-3 text-sm text-[#7a6350]">Last updated: {lastUpdated}</p>}
        </header>

        <article
          className="mt-7 rounded-2xl border border-[#c7ad78]/35 bg-[#fffdf8] p-5 leading-7 text-[#4d3b2b] shadow-sm sm:p-8 lg:p-10 [&_h2]:mt-9 [&_h2]:border-b [&_h2]:border-[#c7ad78]/30 [&_h2]:pb-2 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-medium [&_h2]:text-[#370a06] [&_h2:first-child]:mt-0 [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-[#370a06] [&_a]:break-words [&_a]:font-medium [&_a]:text-[#704d1a] [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-[#370a06] [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6">
          {children}
        </article>
      </div>
    </main>
  )
}

export default function LegalNoticePage() {
  return (
    <PolicyLayout title="Legal Notice">
      <p>
        This website is operated by SWAGAT AT RADA. By accessing and using this website, you agree to comply with and be
        bound by the following terms and conditions.
      </p>

      <h2>General Information</h2>
      <p>
        <strong>Business Name:</strong> SWAGAT AT RADA CORP
        <br />
        <strong>Website:</strong> swagatatrada.com
        <br />
        <strong>Country of Operation:</strong> Philippines
      </p>

      <h2>Intellectual Property</h2>
      <p>
        All content on this website, including but not limited to text, images, logos, and graphics, is the property of
        SWAGAT AT RADA and is protected by applicable intellectual property laws. Unauthorised use, reproduction, or
        distribution of any content is strictly prohibited.
      </p>

      <h2>Limitation of Liability</h2>
      <p>
        SWAGAT AT RADA shall not be liable for any direct, indirect, incidental, or consequential damages arising from
        the use or inability to use this website or its content.
      </p>

      <h2>Governing Law</h2>
      <p>
        This website and its contents are governed by the laws of the Republic of the Philippines. Any disputes arising
        from the use of this website shall be subject to the exclusive jurisdiction of the courts of the Philippines.
      </p>

      <h2>Contact Us</h2>
      <p>
        For any legal inquiries, please contact us at{" "}
        <a href="https://swagatatrada.com">swagatatrada.com</a>.
      </p>
    </PolicyLayout>
  )
}