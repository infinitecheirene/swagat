"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Plus,
  Search,
  X,
  ArrowUpRight,
  Star,
  Flame,
  Leaf,
} from "lucide-react";

import { useCart } from "../../components/cart-provider";

import {
  dishDetails,
  formatPrice,
  slugifyDishName,
  type MenuCategory,
  type MenuItem,
  type SelectedDish,
} from "../../lib/menu-data";
import { getUserFriendlyErrorMessage } from "@/lib/errors";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

type ProductRecord = {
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
  spice_level?: "Mild" | "Medium" | "Spicy" | "Customizable";
  allergens?: string | null;
  slug: string;
  meta_title?: string | null;
  meta_description?: string | null;
  canonical_url?: string | null;
  og_image?: string | null;
};

type ListItem = MenuItem;

function VeganLabel() {
  return (
    <span className="inline-flex items-center gap-1.5 border border-[#9fbd82]/35 px-2 py-1 text-[11px] font-medium text-[#b8d49f]">
      <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
      Vegan option
    </span>
  );
}

function isProductRecord(value: unknown): value is ProductRecord {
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

function groupProductsByCategory(products: ProductRecord[]): MenuCategory[] {
  const grouped = new Map<string, MenuCategory>();

  for (const product of products) {
    const title = product.category.trim() || "Other";
    const slug = slugifyDishName(title) || "other";
    let category = grouped.get(slug);

    if (!category) {
      category = { title, slug, items: [] };
      grouped.set(slug, category);
    }

    category.items.push({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      fullDescription: product.full_description || undefined,
      price: Number(product.price),
      discountedPrice:
        product.discounted_price === null || product.discounted_price === undefined
          ? undefined
          : Number(product.discounted_price),
      image: product.image || undefined,
      isSpicy: Boolean(product.is_spicy),
      isSwagatFavorite: Boolean(product.is_swagat_favorite),
      veganOption: Boolean(product.vegan_option),
      spiceLevel: product.spice_level,
      allergens: product.allergens || undefined,
      metaTitle: product.meta_title || undefined,
      metaDescription: product.meta_description || undefined,
      canonicalUrl: product.canonical_url || undefined,
      ogImage: product.og_image || undefined,
    });
  }

  return Array.from(grouped.values());
}

function getDishPath(item: ListItem): string | null {
  if (item.canonicalUrl) {
    try {
      return new URL(item.canonicalUrl, window.location.origin).pathname;
    } catch {
      /* fall through to slug */
    }
  }
  return item.slug ? `/menu/${item.slug}` : null;
}

type DishModalProps = {
  dish: SelectedDish | null;
  onClose: () => void;
  onAdd: (dish: MenuItem) => void;
};

function DishModal({ dish, onClose, onAdd }: DishModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!dish) return;

    const previousOverflow = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    const frame = window.requestAnimationFrame(() => closeRef.current?.focus());

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.cancelAnimationFrame(frame);
    };
  }, [dish, onClose]);

  if (!dish) return null;

  const details = dishDetails[dish.name];
  const item = dish as ListItem;
  const hasDiscount =
    item.discountedPrice !== undefined && item.discountedPrice !== null;
  const isFavorite = Boolean(item.isSwagatFavorite);
  const spice = item.isSpicy
    ? item.spiceLevel || details?.spice || "Mild"
    : undefined;
  const fullDescription =
    item.fullDescription || details?.story || dish.description;

  const facts = [
    { label: "Allergens", value: item.allergens || details?.allergens || "Please ask our team" },
    { label: "Ingredients", value: details?.ingredients || dish.description },
    {
      label: "Vegan option",
      value:
        item.veganOption === undefined
          ? "Please ask us"
          : item.veganOption
            ? "Available"
            : "Not available",
    },
    ...(spice ? [{ label: "Spice level", value: spice }] : []),
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#120302]/80 backdrop-blur-sm md:items-center md:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-title"
        className="relative grid h-[100dvh] w-full grid-rows-[36dvh_minmax(0,1fr)] overflow-hidden bg-[#fbf5ea] shadow-2xl md:h-[min(88dvh,700px)] md:max-w-5xl md:grid-cols-[46%_minmax(0,1fr)] md:grid-rows-1 md:border md:border-[#c7ad78]/40"
      >
        {/* Single close button, restyled per breakpoint */}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close dish details"
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-[#250604]/80 text-white backdrop-blur transition hover:bg-[#54170f] md:right-5 md:top-5 md:rounded-none md:border-[#370a06]/20 md:bg-transparent md:text-[#370a06] md:backdrop-blur-none md:hover:border-[#370a06] md:hover:bg-[#370a06] md:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* IMAGE */}
        <div className="relative min-h-0 bg-[#250604]">
          {item.image ? (
            <Image
              src={item.image}
              alt={dish.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 46vw"
              className="object-contain p-6 md:p-10"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-center">
              <span className="font-display text-3xl text-[#c7ad78]/50">
                {dish.name}
              </span>
            </div>
          )}

          {isFavorite && (
            <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 bg-[#120302]/90 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#ff9900] md:left-5 md:top-5">
              <Star className="h-3 w-3" />
              Swagat favorite
            </span>
          )}
        </div>

        {/* CONTENT */}
        <div className="flex min-h-0 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-6 md:px-10 md:pb-8 md:pt-10">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b552d]">
              {dish.category}
            </p>

            <h2
              id="dish-title"
              className="font-display mt-3 text-3xl uppercase leading-[1.08] text-[#370a06] md:max-w-sm md:pr-10 lg:text-4xl"
            >
              {dish.name}
            </h2>

            {/* Badges */}
            {(spice || item.veganOption) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {spice && (
                  <span className="inline-flex items-center gap-1.5 border border-[#9b552d]/30 px-2.5 py-1 text-xs text-[#9b552d]">
                    <Flame className="h-3.5 w-3.5" />
                    {spice}
                  </span>
                )}
                {item.veganOption && (
                  <span className="inline-flex items-center gap-1.5 border border-[#4d6b3a]/30 px-2.5 py-1 text-xs text-[#4d6b3a]">
                    <Leaf className="h-3.5 w-3.5" />
                    Vegan option
                  </span>
                )}
              </div>
            )}

            {/* Description */}
            <div className="mt-6 space-y-3 text-sm leading-7 text-[#2a0d09]/80">
              <p className="text-base text-[#370a06]">{dish.description}</p>
              {fullDescription !== dish.description && <p>{fullDescription}</p>}
            </div>

            {/* Facts */}
            <dl className="mt-7 divide-y divide-[#370a06]/10 border-y border-[#370a06]/10">
              {facts.map(({ label, value }) => (
                <div
                  key={label}
                  className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 py-3 text-sm"
                >
                  <dt className="text-[#2a0d09]/50">{label}</dt>
                  <dd className="break-words text-[#370a06]">{value}</dd>
                </div>
              ))}
            </dl>

            {dish.slug && (
              <Link
                href={`/menu/${dish.slug}`}
                className="mt-6 inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#9b552d] transition hover:text-[#370a06]"
              >
                View dish page
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {/* Order bar: always visible, never scrolls away */}
          <div className="shrink-0 border-t border-[#370a06]/10 bg-[#fbf5ea] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-10 md:py-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-baseline gap-2">
                {hasDiscount && (
                  <span className="text-sm text-[#2a0d09]/40 line-through">
                    {formatPrice(dish.price)}
                  </span>
                )}
                <span className="text-2xl font-semibold text-[#370a06]">
                  {formatPrice(hasDiscount ? item.discountedPrice! : dish.price)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAdd(dish);
                  onClose();
                }}
                className="inline-flex h-12 min-w-[160px] flex-1 items-center justify-center gap-2 bg-[#370a06] px-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#f4ead8] transition hover:bg-[#54170f] md:flex-none"
              >
                <Plus className="h-4 w-4" />
                Add to order
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SwagatFavoriteDish({
  item,
  onSelect,
  onAdd,
  added,
}: {
  item: ListItem;
  onSelect: () => void;
  onAdd: () => void;
  added: boolean;
}) {
  return (
    <article className="grid overflow-hidden border border-[#c7ad78]/25 bg-[#250604] md:grid-cols-2">
      {/* Image */}
      <button
        type="button"
        onClick={onSelect}
        aria-label={`View ${item.name}`}
        className="group relative min-h-[280px] overflow-hidden bg-[#1a0806] text-left md:min-h-[420px]"
      >
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full min-h-[280px] items-center justify-center p-8 text-center">
            <span className="font-display text-3xl text-[#c7ad78]/45">
              {item.name}
            </span>
          </div>
        )}

        <span className="absolute left-5 top-5 inline-flex items-center gap-2 bg-[#120302]/90 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-[#ff9900]">
          <Star className="h-3 w-3" />
          Swagat Favorite
        </span>
      </button>

      {/* Information */}
      <div className="flex flex-col justify-center p-7 sm:p-10 md:p-14">
        <h3 className="font-display mt-5 text-4xl uppercase leading-tight text-[#f3e8d6] sm:text-5xl">
          {item.name}
        </h3>

        <p className="mt-5 max-w-md text-sm leading-7 text-[#f3e8d6]/65">
          {item.description}
        </p>
        {(item.isSpicy || item.veganOption) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {item.isSpicy && (
              <span className="inline-flex w-fit items-center gap-1.5 border border-[#ff9900]/35 px-2.5 py-1 text-xs text-[#ffb84d]">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {item.spiceLevel || "Mild"}
              </span>
            )}
            {item.veganOption && <VeganLabel />}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-5 border-t border-white/15 pt-6">
          <p className="text-2xl font-semibold text-[#c7ad78]">
            {item.discountedPrice !== undefined && item.discountedPrice !== null ? (
              <>
                <span className="mr-2 text-base text-[#f3e8d6]/45 line-through">
                  {formatPrice(item.price)}
                </span>
                {formatPrice(item.discountedPrice)}
              </>
            ) : (
              formatPrice(item.price)
            )}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => (window.location.href = `/menu/${item.slug}`)}
              className="inline-flex h-11 items-center gap-2 border border-white/25 px-4 text-xs font-medium uppercase tracking-wider text-[#f3e8d6] transition hover:border-[#ff9900] hover:bg-[#ff9900] hover:text-[#120302]"
            >
              Details
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onAdd}
              aria-label={`Add ${item.name} to cart`}
              className="inline-flex h-11 items-center gap-2 bg-[#ff9900] px-4 text-xs font-medium uppercase tracking-wider text-[#120302] transition hover:bg-[#f3e8d6]"
            >
              {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {added ? "Added" : "Add"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function MenuLoadingSkeleton() {
  return (
    <div role="status" aria-label="Loading menu" className="space-y-16">
      {[0, 1].map((section) => (
        <section key={section} aria-hidden="true" className="space-y-8">
          <div className="flex items-end justify-between gap-5 border-b border-[#c7ad78]/30 pb-6">
            <Skeleton className="h-10 w-2/3 rounded-none sm:h-12 sm:w-2/5" />
            <Skeleton className="hidden h-4 w-20 rounded-none sm:block" />
          </div>

          <div className="grid overflow-hidden border border-[#c7ad78]/25 bg-[#250604] md:grid-cols-2">
            <Skeleton className="min-h-[280px] rounded-none md:min-h-[420px]" />
            <div className="flex flex-col justify-center gap-5 p-7 sm:p-10 md:p-14">
              <Skeleton className="h-3 w-2/5 rounded-none" />
              <Skeleton className="h-10 w-4/5 rounded-none sm:h-12" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-full rounded-none" />
                <Skeleton className="h-3 w-4/5 rounded-none" />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-6">
                <Skeleton className="h-8 w-24 rounded-none" />
                <Skeleton className="h-11 w-28 rounded-none" />
              </div>
            </div>
          </div>

          <div className="grid gap-x-12 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex items-center gap-4 border-b border-white/10 py-6"
              >
                <Skeleton className="h-20 w-20 shrink-0 rounded-none sm:h-24 sm:w-24" />
                <div className="min-w-0 flex-1 space-y-3">
                  <Skeleton className="h-4 w-2/3 rounded-none" />
                  <Skeleton className="h-3 w-full rounded-none" />
                  <Skeleton className="h-3 w-4/5 rounded-none" />
                </div>
                <Skeleton className="h-9 w-9 shrink-0 rounded-none" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function MenuPage() {
  const { addItem } = useCart();
  const { toast } = useToast();

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [selected, setSelected] = useState<SelectedDish | null>(null);
  const [addedName, setAddedName] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const timer = useRef<number | undefined>(undefined);
  const categoryPickerRef = useRef<HTMLDetailsElement | null>(null);

  // True while we have pushed a dish URL onto the history stack
  const pushedRef = useRef(false);

  const activeCategoryTitle =
    categories.find((category) => category.slug === activeCategory)?.title ?? "Choose a category";
  const visibleCategoryOptions = categories.filter((category) =>
    category.title.toLowerCase().includes(categorySearch.trim().toLowerCase()),
  );

  const openDish = (item: ListItem, categoryTitle: string) => {
    const path = getDishPath(item);

    if (path) {
      if (pushedRef.current) {
        window.history.replaceState(null, "", path);
      } else {
        window.history.pushState(null, "", path);
        pushedRef.current = true;
      }
    }

    setSelected({ ...item, category: categoryTitle });
  };

  const close = useCallback(() => {
    setSelected(null);

    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back(); // returns the address bar to /menu
    }
  }, []);

  // Browser Back button closes the modal
  useEffect(() => {
    const onPopState = () => {
      pushedRef.current = false;
      setSelected(null);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const add = (item: MenuItem) => {
    addItem({
      id: String(item.id ?? item.slug ?? item.name),
      name: item.name,
      price: Number(item.discountedPrice ?? item.price),
      image: item.image,
    });

    setAddedName(item.name);

    window.clearTimeout(timer.current);

    timer.current = window.setTimeout(() => {
      setAddedName(null);
    }, 1500);
  };

  const retryLoading = () => {
    setLoadError(null);
    setLoading(true);
    setRetryCount((count) => count + 1);
  };

  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    const fetchProducts = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        const response = await fetch("/api/product?paginate=false", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Product request failed (${response.status})`);
        }

        const products: unknown = await response.json();
        if (!Array.isArray(products) || !products.every(isProductRecord)) {
          throw new Error("The product list response was invalid.");
        }

        const nextCategories = groupProductsByCategory(products);
        if (isCurrent) {
          setCategories(nextCategories);
          setActiveCategory(nextCategories[0]?.slug ?? "");
        }
      } catch (error) {
        console.error("Failed to load menu products:", error);
        if (isCurrent) {
          const message = controller.signal.aborted
            ? "The menu is taking longer than expected. Please try again."
            : getUserFriendlyErrorMessage(
                error,
                "We couldn’t load the menu. Please try again.",
              );
          setLoadError(message);
          toast({
            title: "Menu unavailable",
            description: message,
            variant: "destructive",
            id: "menu-load-error",
          });
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (isCurrent) setLoading(false);
      }
    };

    void fetchProducts();
    return () => {
      isCurrent = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [retryCount, toast]);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (categories.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visibleSections[0]) {
          setActiveCategory(visibleSections[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -65% 0px", threshold: 0 },
    );

    categories.forEach(({ slug }) => {
      const section = document.getElementById(slug);
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, [categories]);

  return (
    <main className="min-h-screen bg-[#120302] text-[#efeee6]">

      {/* HERO */}

      <header className="relative isolate overflow-hidden border-b border-[#c7ad78]/15 px-6 pb-10 pt-24 text-center md:pt-32">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-cover bg-center opacity-30"
          style={{ backgroundImage: "url('/hero-banner.png')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-[#120302]/60 via-[#120302]/80 to-[#120302]"
        />
        <p className="text-md uppercase tracking-[0.35em] text-[#ff9900]">
          A taste of tradition
        </p>

        <h1 className="font-display mt-6 text-7xl font-semibold uppercase leading-none tracking-wide text-[#f3e8d6] md:text-[10rem]">
          Our Menu<span className="text-[#ff9900]">.</span>
        </h1>

        <p className="mx-auto mt-4 text-md leading-7 text-[#efeee6]/75 md:text-base">
          Discover the rich flavours of India, thoughtfully prepared
          with authentic spices, treasured recipes, and a passion
          for exceptional dining.
        </p>
      </header>

      {categories.length > 0 && (
        <div className="sticky top-20 z-40 border-y border-[#c7ad78]/20 bg-[#120302]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#c7ad78]/65">Currently viewing</p>
              <p className="truncate text-lg font-bold uppercase tracking-[0.12em] text-[#f3e8d6]">
                {activeCategoryTitle}
              </p>
            </div>

            <details ref={categoryPickerRef} className="group relative shrink-0">
              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 border border-[#c7ad78]/35 bg-[#250604] px-3 text-xs font-semibold uppercase tracking-[0.1em] text-[#f3e8d6] transition-colors hover:border-[#ff9900]/60 hover:text-[#ffb84d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9900] [&::-webkit-details-marker]:hidden sm:px-4 sm:text-sm">
                <span className="hidden sm:inline">Browse categories</span>
                <span className="sm:hidden">Categories</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 w-[min(90vw,24rem)] border border-[#c7ad78]/30 bg-[#1b0503] p-3 shadow-2xl shadow-black/50">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#c7ad78]/65" aria-hidden="true" />
                  <input
                    type="search"
                    value={categorySearch}
                    onChange={(event) => setCategorySearch(event.target.value)}
                    placeholder="Find a category"
                    aria-label="Search menu categories"
                    className="h-10 w-full border border-[#c7ad78]/25 bg-[#120302] pl-9 pr-3 text-sm text-[#f3e8d6] outline-none placeholder:text-[#f3e8d6]/40 focus:border-[#ff9900]/70"
                  />
                </label>
                <nav aria-label="Menu categories" className="mt-2 max-h-72 overflow-y-auto overscroll-contain">
                  {visibleCategoryOptions.length > 0 ? (
                    <ul className="space-y-1">
                      {visibleCategoryOptions.map((category) => (
                        <li key={category.slug}>
                          <a
                            href={`#${category.slug}`}
                            onClick={() => {
                              setActiveCategory(category.slug);
                              setCategorySearch("");
                              if (categoryPickerRef.current) categoryPickerRef.current.open = false;
                            }}
                            aria-current={activeCategory === category.slug ? "location" : undefined}
                            className="flex min-h-10 items-center justify-between gap-3 px-3 py-2 text-sm text-[#f3e8d6]/75 transition-colors hover:bg-white/5 hover:text-[#ffb84d] [&[aria-current=location]]:bg-[#ff9900]/10 [&[aria-current=location]]:text-[#ffb84d]"
                          >
                            <span className="truncate">{category.title}</span>
                            <span className="shrink-0 text-xs tabular-nums text-[#c7ad78]/55">
                              {category.items.length}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-3 py-5 text-center text-sm text-[#f3e8d6]/55">
                      No categories match “{categorySearch}”.
                    </p>
                  )}
                </nav>
              </div>
            </details>
          </div>
        </div>
      )}

      {/* MENU CATEGORIES */}
      <div
        className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24"
        aria-busy={loading}
      >
        {loading ? (
          <MenuLoadingSkeleton />
        ) : loadError ? (
          <div role="alert" className="border border-[#c7ad78]/25 bg-[#250604] p-8 text-center">
            <p className="text-[#f3e8d6]">{loadError}</p>
            <button
              type="button"
              onClick={retryLoading}
              className="mt-4 border border-[#c7ad78]/40 px-5 py-2 text-sm text-[#f3e8d6] transition hover:bg-[#c7ad78]/15"
            >
              Try again
            </button>
          </div>
        ) : categories.length === 0 ? (
          <p className="border border-[#c7ad78]/25 bg-[#250604] p-8 text-center text-[#f3e8d6]/70">
            Our menu is being prepared. Please check back soon.
          </p>
        ) : categories.map((category) => {
          const items = category.items as ListItem[];

          const favorites = items.filter((item) => item.isSwagatFavorite);
          const regularItems = items.filter((item) => !item.isSwagatFavorite);

          return (
            <section
              key={category.slug}
              id={category.slug}
              aria-labelledby={`${category.slug}-title`}
              className="scroll-mt-36 mb-24 last:mb-0 md:mb-32"
            >

              {/* CATEGORY HEADING */}
              <div className="mb-10 flex items-end justify-between gap-5 border-b border-[#c7ad78]/30 pb-6 md:mb-14 md:pb-8">
                <div>
                  <h2
                    id={`${category.slug}-title`}
                    className="font-display text-4xl font-semibold uppercase leading-tight text-[#f3e8d6] sm:text-5xl md:text-7xl"
                  >
                    {category.title}
                  </h2>
                </div>

                <span className="hidden pb-2 text-xs uppercase tracking-widest text-[#c7ad78]/70 sm:block">
                  {items.length} Dishes
                </span>
              </div>

              {/* DYNAMIC SWAGAT FAVORITES */}
              {favorites.length > 0 && (
                <div className="mb-12 space-y-8">
                  {favorites.map((favorite) => (
                    <SwagatFavoriteDish
                      key={favorite.id ?? favorite.slug ?? favorite.name}
                      item={favorite}
                      added={addedName === favorite.name}
                      onSelect={() => openDish(favorite, category.title)}
                      onAdd={() => add(favorite)}
                    />
                  ))}
                </div>
              )}

              {/* REGULAR DISH LIST */}
              {regularItems.length > 0 && (
                <div>
                  <ul className="grid gap-x-12 md:grid-cols-2">

                    {regularItems.map((item) => {
                      const added = addedName === item.name;

                      return (
                        <li
                          key={item.id ?? item.slug ?? item.name}
                          className="group flex items-center gap-4 border-b border-white/10 py-6 transition-colors hover:border-[#c7ad78]/50"
                        >

                          {/* Small dish image */}

                          <button
                            type="button"
                            onClick={() => openDish(item, category.title)}
                            aria-label={`View ${item.name}`}
                            className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-[#c7ad78]/25 bg-[#250604] text-center sm:h-24 sm:w-24"
                          >
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                sizes="96px"
                                className="object-contain p-2 transition-transform duration-500 group-hover:scale-110"
                              />
                            ) : (
                              <span className="font-display px-1 text-xs leading-tight text-[#c7ad78]/60">
                                {item.name}
                              </span>
                            )}
                          </button>

                          {/* Dish details */}
                          <button
                            type="button"
                            onClick={() => openDish(item, category.title)}
                            aria-haspopup="dialog"
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold uppercase tracking-wide text-[#f3e8d6] transition-colors group-hover:text-[#ff9900] sm:text-base">
                                {item.name}
                              </span>

                              <span className="shrink-0 text-sm font-semibold text-[#c7ad78]">
                                {item.discountedPrice !== undefined && item.discountedPrice !== null ? (
                                  <>
                                    <span className="mr-2 text-xs text-[#efeee6]/40 line-through">
                                      {formatPrice(item.price)}
                                    </span>
                                    {formatPrice(item.discountedPrice)}
                                  </>
                                ) : (
                                  formatPrice(item.price)
                                )}
                              </span>
                            </span>

                            <span className="mt-2 line-clamp-2 block text-xs leading-6 text-[#efeee6]/60 sm:text-sm">
                              {item.description}
                            </span>
                            {(item.isSpicy || item.veganOption) && (
                              <span className="mt-2 flex flex-wrap items-center gap-2">
                                {item.isSpicy && (
                                  <span className="inline-flex items-center gap-1.5 text-xs text-[#ffb84d]">
                                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                                    {item.spiceLevel || "Mild"}
                                  </span>
                                )}
                                {item.veganOption && <VeganLabel />}
                              </span>
                            )}
                          </button>

                          {/* Add button */}

                          <button
                            type="button"
                            onClick={() => add(item)}
                            aria-label={`Add ${item.name} to cart`}
                            className={`flex h-9 w-9 shrink-0 items-center justify-center border transition ${added
                                ? "border-[#ff9900] bg-[#ff9900] text-[#120302]"
                                : "border-white/25 text-[#efeee6] hover:border-[#ff9900] hover:bg-[#ff9900] hover:text-[#120302]"
                              }`}
                          >
                            {added ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <Plus className="h-4 w-4" />
                            )}
                          </button>
                        </li>
                      );
                    })}

                  </ul>
                </div>
              )}

            </section>
          );
        })}
      </div>

      {/* FOOTER NOTE */}
      <div className="border-t border-[#c7ad78]/20 px-6 py-16 text-center">
        <p className="font-display text-3xl uppercase text-[#f3e8d6] md:text-4xl">
          Made with tradition.
        </p>

        <p className="mt-4 text-xs uppercase tracking-[0.25em] text-[#ff9900]">
          Served with warmth.
        </p>
      </div>

      {/* CART FEEDBACK */}
      <p role="status" aria-live="polite" className="sr-only">
        {addedName ? `${addedName} added to cart` : ""}
      </p>

      {/* MODAL */}
      <DishModal
        dish={selected}
        onClose={close}
        onAdd={add}
      />

    </main>
  );
}