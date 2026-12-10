import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Flame, Leaf, Star } from "lucide-react";
import { formatPrice, slugifyDishName } from "../../../lib/menu-data";
import type { SpiceLevel } from "../../../lib/menu-data";
import AddToCartButton from "@/components/cart/add-to-cart-button";

type PublicProduct = {
  id: number;
  name: string;
  description: string;
  full_description?: string | null;
  category: string;
  price: number | string;
  discounted_price?: number | string | null;
  image?: string | null;
  is_spicy?: boolean;
  is_swagat_favorite?: boolean;
  vegan_option?: boolean;
  spice_level?: SpiceLevel;
  allergens?: string | null;
  slug: string;
  meta_title?: string | null;
  meta_description?: string | null;
  canonical_url?: string | null;
  og_image?: string | null;
};

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

function isPublicProduct(value: unknown): value is PublicProduct {
  if (!value || typeof value !== "object") return false;

  const product = value as Record<string, unknown>;
  return (
    typeof product.id === "number" &&
    typeof product.name === "string" &&
    typeof product.description === "string" &&
    typeof product.category === "string" &&
    typeof product.slug === "string" &&
    (typeof product.price === "number" || typeof product.price === "string")
  );
}

async function getProduct(slug: string): Promise<PublicProduct | null> {
  const response = await fetch(`${API_BASE_URL}/api/products/${encodeURIComponent(slug)}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Product request failed (${response.status})`);
  }

  const payload: unknown = await response.json();
  const product =
    payload && typeof payload === "object" && "data" in payload
      ? payload.data
      : payload;

  if (!isPublicProduct(product)) {
    throw new Error("The product response was invalid.");
  }

  return product;
}

type MenuDishPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: MenuDishPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return {
      title: "Dish not found | Swagat at Rada",
      robots: { index: false, follow: false },
    };
  }

  const title = product.meta_title || `${product.name} | Swagat at Rada`;
  const description = product.meta_description || product.description;
  const canonical =
    product.canonical_url ||
    `${(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "")}/menu/${product.slug}`;
  const image = product.og_image || product.image;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "article",
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
  };
}

export default async function MenuDishPage({ params }: MenuDishPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();

  const price = Number(product.price);
  const discounted =
    product.discounted_price === null || product.discounted_price === undefined
      ? null
      : Number(product.discounted_price);
  const hasDiscount = discounted !== null && discounted < price;
  const finalPrice = hasDiscount ? discounted : price;
  const categorySlug = slugifyDishName(product.category);
  const spiceLevel = product.is_spicy
    ? product.spice_level || "Mild"
    : null;

  const longDescription =
    product.full_description && product.full_description !== product.description
      ? product.full_description
      : null;

  // Only show rows we actually have data for
  const facts = [
    {
      label: "Vegan option",
      value:
        product.vegan_option === undefined
          ? null
          : product.vegan_option
            ? "Available"
            : "Not available",
    },
    ...(spiceLevel ? [{ label: "Spice level", value: spiceLevel }] : []),
    { label: "Allergens", value: product.allergens || "Please ask our team" },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));

  return (
    <main className="min-h-screen bg-[#120302] px-5 pb-20 pt-28 text-[#efeee6] sm:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <Link
            href={`/menu#${categorySlug}`}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#c7ad78] transition hover:text-[#ff9900]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {product.category}
          </Link>
        </nav>

        <article className="grid overflow-hidden border border-[#c7ad78]/25 bg-[#250604] lg:grid-cols-[1.05fr_1fr]">
          {/* IMAGE */}
          <div className="relative aspect-[4/3] bg-[#1a0806] lg:aspect-auto lg:min-h-[600px]">
            {product.image ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 53vw"
                className="object-contain p-8 md:p-12"
              />
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-center font-display text-3xl text-[#c7ad78]/45">
                {product.name}
              </div>
            )}

            {product.is_swagat_favorite && (
              <span className="absolute left-5 top-5 inline-flex items-center gap-2 bg-[#120302]/90 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-[#ff9900]">
                <Star className="h-3 w-3" />
                Swagat favorite
              </span>
            )}
          </div>

          {/* DETAILS */}
          <div className="flex flex-col p-7 sm:p-10 lg:p-12">
            <p className="text-xs uppercase tracking-[0.25em] text-[#c7ad78]">
              {product.category}
            </p>

            <h1 className="font-display mt-4 text-4xl uppercase leading-[1.05] text-[#f3e8d6] sm:text-5xl">
              {product.name}
            </h1>

            {(spiceLevel || product.vegan_option) && (
              <div className="mt-5 flex flex-wrap gap-2">
                {spiceLevel && (
                  <span className="inline-flex items-center gap-1.5 border border-[#ff9900]/40 px-3 py-1 text-xs text-[#ff9900]">
                    <Flame className="h-3.5 w-3.5" />
                    {spiceLevel}
                  </span>
                )}
                {product.vegan_option && (
                  <span className="inline-flex items-center gap-1.5 border border-[#9fc27a]/40 px-3 py-1 text-xs text-[#9fc27a]">
                    <Leaf className="h-3.5 w-3.5" />
                    Vegan option
                  </span>
                )}
              </div>
            )}

            <div className="mt-6 max-w-prose space-y-4 text-sm leading-7 text-[#f3e8d6]/70">
              <p className="text-base text-[#f3e8d6]/90">{product.description}</p>
              {longDescription && <p>{longDescription}</p>}
            </div>

            <dl className="mt-8 divide-y divide-white/10 border-y border-white/10">
              {facts.map(({ label, value }) => (
                <div
                  key={label}
                  className="grid grid-cols-[110px_minmax(0,1fr)] gap-4 py-3 text-sm"
                >
                  <dt className="text-[#f3e8d6]/50">{label}</dt>
                  <dd className="break-words text-[#f3e8d6]">{value}</dd>
                </div>
              ))}
            </dl>

            {/* PURCHASE */}
            <div className="mt-auto flex flex-col gap-5 pt-10 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#f3e8d6]/45">
                  Price
                </p>
                <p className="mt-1 flex items-baseline gap-3 text-3xl font-semibold text-[#c7ad78]">
                  {hasDiscount && (
                    <span className="text-base font-normal text-[#f3e8d6]/40 line-through">
                      {formatPrice(price)}
                    </span>
                  )}
                  {formatPrice(finalPrice)}
                </p>
              </div>

              <AddToCartButton
                id={String(product.id)}
                name={product.name}
                price={finalPrice}
                image={product.image || undefined}
              />
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}