import type { Metadata } from "next";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Menu | Swagat at Rada",
  description:
    "Explore Swagat at Rada's Indian menu in Makati, including signature dishes, appetizers, tandoor specials, and more.",
  alternates: {
    canonical: "/menu",
  },
  openGraph: {
    title: "Menu | Swagat at Rada",
    description:
      "Explore authentic Indian dishes, prepared with treasured recipes and traditional spices at Swagat at Rada.",
    url: "/menu",
    images: [
      {
        url: "/hero-banner.png",
        alt: "Dining at Swagat at Rada",
      },
    ],
    type: "website",
  },
};

export default function MenuLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
