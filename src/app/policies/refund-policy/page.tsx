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

export default function RefundPolicyPage() {
    return (
        <PolicyLayout title="Return and Refund Policy">
            <p>
                <strong>Effective Date:</strong> September 26, 2026
            </p>
            <p>At SWAGAT AT RADA, we take pride in the quality of our food and service. Your satisfaction is our priority.</p>

            <h2>Food Orders</h2>
            <p>
                Due to the nature of food products, we generally do not accept returns once an order has been delivered or
                picked up. However, if you are unsatisfied with your order for any of the following reasons, please contact us
                immediately:
            </p>
            <ul>
                <li>Wrong item delivered</li>
                <li>Missing items from your order</li>
                <li>Food quality issue or spoilage upon delivery</li>
            </ul>

            <h2>Refund Eligibility</h2>
            <p>Refund requests must be made on the same day of delivery. We will review each request on a case-by-case basis and may offer one of the following resolutions:</p>
            <ul>
                <li>Full or partial refund to your original payment method</li>
                <li>Replacement of the item</li>
                <li>Store credit for a future order</li>
            </ul>

            <h2>Non-Refundable Items</h2>
            <ul>
                <li>Orders that have been partially or fully consumed</li>
                <li>Requests made after the same day of delivery</li>
                <li>Dissatisfaction due to personal taste preferences</li>
            </ul>

            <h2>How to Request a Refund</h2>
            <p>
                To request a refund, please contact us at{" "}
                <a href="https://swagatatrada.com">swagatatrada.com</a>.
            </p>
            <p>
                Please provide your order details and a description of the issue. We aim to resolve all concerns within 1–2
                business days.
            </p>

            <h2>Changes to This Policy</h2>
            <p>SWAGAT AT RADA reserves the right to update this policy at any time. Changes will be reflected on this page.</p>
        </PolicyLayout>
    )
}