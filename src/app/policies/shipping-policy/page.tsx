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

export default function ShippingPolicyPage() {
    return (
        <PolicyLayout title="Shipping Policy">
            <p>
                <strong>Effective Date:</strong> September 26, 2026
            </p>
            <p>
                Thank you for dining and ordering with SWAGAT AT RADA. Please read our shipping policy carefully before placing
                your order.
            </p>

            <h2>Order Processing</h2>
            <p>All orders are processed promptly upon confirmation of payment.</p>

            <h2>Delivery Areas</h2>
            <p>
                We deliver within our designated delivery area only. Orders placed outside our delivery area will not be
                fulfilled. Please contact us to confirm if your location is within our delivery coverage.
            </p>

            <h2>Delivery Times</h2>
            <ul>
                <li>Same-day delivery is our standard — orders will be delivered on the same day they are placed, subject to order cut-off times.</li>
                <li>
                    If you require delivery on a specific future date, please indicate your preferred date at the time of ordering
                    and we will do our best to accommodate your request.
                </li>
            </ul>

            <h2>Shipping Fees</h2>
            <p>
                Shipping fees are calculated at checkout based on your delivery location and order size. Free delivery may be
                available for orders above a minimum amount — check our current promotions for details.
            </p>

            <h2>Order Tracking</h2>
            <p>Once your order has been dispatched, you will receive a notification with tracking details where applicable.</p>

            <h2>Failed Deliveries</h2>
            <p>
                If a delivery attempt is unsuccessful due to an incorrect address or unavailability of the recipient, additional
                delivery charges may apply for re-delivery.
            </p>

            <h2>Contact Us</h2>
            <p>
                For any shipping-related inquiries, please reach out to us at{" "}
                <a href="https://swagatatrada.com">swagatatrada.com</a>.
            </p>
        </PolicyLayout>
    )
}