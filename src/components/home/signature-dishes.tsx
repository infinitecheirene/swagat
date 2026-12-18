"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Flame, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "../cart-provider";
import { ApiError, getUserFriendlyErrorMessage } from "@/lib/errors";
import { Skeleton } from "@/components/ui/skeleton";

type ProductRecord = {
  id: number;
  category: string;
  name: string;
  price: number | string;
  discounted_price?: number | string | null;
  description: string;
  full_description?: string | null;
  image?: string | null;
  is_swagat_favorite: boolean;
  is_spicy?: boolean;
  vegan_option?: boolean;
  spice_level?: SpiceLevel | null;
  allergens?: string | null;
};

type SpiceLevel = "Mild" | "Medium" | "Spicy" | "Customizable";

export type SignatureDish = {
  id: number | string;
  category: string;
  name: string;
  price: number;
  description: string;
  fullDescription?: string | null;
  image: string | null;
  isSpicy?: boolean;
  veganOption?: boolean;
  spiceLevel?: SpiceLevel | null;
  allergens?: string | null;
};

function isProductRecord(value: unknown): value is ProductRecord {
  if (!value || typeof value !== "object") return false;

  const product = value as Record<string, unknown>;
  return (
    typeof product.id === "number" &&
    typeof product.category === "string" &&
    typeof product.name === "string" &&
    (typeof product.price === "number" || typeof product.price === "string") &&
    typeof product.description === "string" &&
    typeof product.is_swagat_favorite === "boolean"
  );
}

function getImageUrl(image: string | null | undefined): string | null {
  if (!image) return null;
  if (/^https?:\/\//i.test(image)) return image;

  const apiBaseUrl = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
  ).replace(/\/+$/, "");
  return `${apiBaseUrl}/${image.replace(/^\/+/, "")}`;
}

function getFavoriteDishes(products: ProductRecord[]): SignatureDish[] {
  const categories = new Set<string>();

  return products
    .filter((product) => product.is_swagat_favorite)
    .filter((product) => {
      const category = product.category.trim().toLowerCase();
      if (categories.has(category)) return false;
      categories.add(category);
      return true;
    })
    .slice(0, 4)
    .map((product) => ({
      id: product.id,
      category: product.category,
      name: product.name,
      price: Number(product.discounted_price ?? product.price),
      description: product.description,
      fullDescription: product.full_description,
      image: getImageUrl(product.image),
      isSpicy: product.is_spicy,
      veganOption: product.vegan_option,
      spiceLevel: product.spice_level,
      allergens: product.allergens,
    }));
}

function formatPrice(price: number): string {
  return `₱${price.toLocaleString("en-PH")}`;
}

export default function SignatureDishes() {
  const { addItem } = useCart();
  const [dishes, setDishes] = useState<SignatureDish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchFavoriteDishes() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(
          "/api/product?is_swagat_favorite=true&paginate=false",
          { cache: "no-store" },
        );
        let data: unknown;
        try {
          data = await response.json();
        } catch {
          throw new ApiError("The service returned an invalid response.", 502);
        }

        if (!response.ok) {
          throw new ApiError(
            data && typeof data === "object" && "message" in data &&
              typeof data.message === "string"
              ? data.message
              : "Unable to load Swagat favorites.",
            response.status,
          );
        }
        if (!Array.isArray(data) || !data.every(isProductRecord)) {
          throw new ApiError("The service returned an invalid response.", 502);
        }

        const favoriteDishes = getFavoriteDishes(data);
        if (!favoriteDishes.every((dish) => Number.isFinite(dish.price))) {
          throw new ApiError("The service returned an invalid dish price.", 502);
        }
        if (!cancelled) setDishes(favoriteDishes);
      } catch (fetchError) {
        if (!cancelled) {
          setError(
            getUserFriendlyErrorMessage(
              fetchError,
              "Unable to load Swagat favorites. Please try again.",
            ),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchFavoriteDishes();
    return () => {
      cancelled = true;
    };
  }, [retry]);

  return (
    <section className="mx-auto max-w-[1500px] px-5 py-16 sm:py-24 md:px-10 md:py-32">
      <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
        <div>
          <h2 className="font-display mt-5 text-[clamp(2rem,4vw,3.2rem)] font-light uppercase leading-none tracking-[0.02em]">
            Swagat <span className="italic text-[#ff9900]">Favorites</span>
          </h2>
          <p className="mt-6 max-w-lg text-sm leading-7 text-white/55 sm:text-base">
            Discover our most popular dishes, chosen by Swagat.
          </p>
        </div>
        <Link
          href="/menu"
          className="group inline-flex items-center gap-2 text-[16px] uppercase tracking-[0.26em] text-[#ff9900] hover:underline hover:underline-offset-3"
        >
          Browse Menu
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div
        className="mt-14 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4"
        aria-busy={loading}
      >
        {loading ? (
          <div
            className="col-span-full grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4"
            role="status"
            aria-label="Loading Swagat favorites"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <figure
                key={index}
                aria-hidden="true"
                className={`space-y-5 ${["", "lg:mt-16", "lg:mt-6", "lg:mt-24"][index]}`}
              >
                <Skeleton className="aspect-[4/5] w-full rounded-none bg-white/[0.08]" />
                <div className="space-y-3">
                  <Skeleton className="h-6 w-2/3 rounded-none bg-white/[0.08]" />
                  <Skeleton className="h-4 w-full rounded-none bg-white/[0.06]" />
                  <Skeleton className="h-10 w-32 rounded-none bg-white/[0.08]" />
                </div>
              </figure>
            ))}
          </div>
        ) : error ? (
          <div className="col-span-full text-sm text-white/70" role="alert">
            <p className="font-medium text-white">Favorites are temporarily unavailable.</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
              className="mt-3 min-h-10 text-[#ff9900] underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        ) : dishes.map((dish, index) => (
          <figure
            key={dish.id}
            className={`group ${["", "lg:mt-16", "lg:mt-6", "lg:mt-24"][index]}`}
          >
            <div className="relative overflow-hidden bg-[#1b1b16]">
              <Link
                href="/menu"
                className="block w-full text-left"
                aria-label={`View details for ${dish.name}`}
              >
                {dish.image ? (
                  <Image
                    src={dish.image}
                    alt={dish.name}
                    width={800}
                    height={1000}
                    className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                ) : (
                  <span className="font-display flex aspect-[4/5] items-center justify-center p-8 text-center text-3xl text-[#c7ad78]/50">
                    {dish.name}
                  </span>
                )}
              </Link>
              <span className="absolute left-0 top-0 bg-[#0d0d0b]/75 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#c7ad78]">
                {dish.category}
              </span>
            </div>

            <figcaption className="mt-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3">
                <Link
                  href="/menu"
                  className="font-display text-left text-2xl leading-none hover:text-[#ff9900]"
                >
                  {dish.name}
                </Link>
                <span className="whitespace-nowrap font-mono text-[16px] text-[#c7ad78]">
                  {formatPrice(dish.price)}
                </span>
              </div>
              <p className="text-md mt-3 leading-relaxed text-white/55">
                {dish.description}
              </p>
              {dish.isSpicy && (
                <span className="mt-3 inline-flex items-center gap-1.5 border border-[#ff9900]/35 px-2.5 py-1 text-xs text-[#ffb84d]">
                  <Flame className="h-3.5 w-3.5" />
                  {dish.spiceLevel || "Mild"}
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  addItem({
                    id: String(dish.id),
                    name: dish.name,
                    price: dish.price,
                    image: dish.image ?? undefined,
                  })
                }
                className="mt-5 inline-flex h-10 items-center gap-2 border border-white/15 px-4 text-[10px] uppercase tracking-[0.22em] transition-colors hover:border-[#ff9900] hover:text-[#ff9900]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add to cart
              </button>
            </figcaption>
          </figure>
        ))}
      </div>

    </section>
  );
}
