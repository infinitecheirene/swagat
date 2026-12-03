"use client";

import Image from "next/image";
import { Flame, Info, Plus, X } from "lucide-react";
import { useEffect } from "react";
import { useCart } from "../cart-provider";
import { formatPrice } from "../../lib/menu-data";
import type { SignatureDish } from "./signature-dishes";

type Props = {
  dish: SignatureDish | null;
  onClose: () => void;
};

export default function DishModal({ dish, onClose }: Props) {
  const { addItem } = useCart();

  useEffect(() => {
    if (!dish) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [dish, onClose]);

  if (!dish) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm md:items-center md:p-6"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signature-dish-modal-title"
        className="relative max-h-[92svh] w-full max-w-3xl overflow-y-auto border border-white/15 bg-[#0d0d0b] p-4 shadow-2xl sm:p-6 md:max-h-[90vh] md:p-8"
      >
        <button
          type="button"
          aria-label="Close dish details"
          onClick={onClose}
          className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center border border-white/15 bg-[#0d0d0b]/80 hover:border-[#ff9900] hover:text-[#ff9900]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid gap-7 md:grid-cols-[0.85fr_1.15fr]">
          <div className="relative min-h-[280px] overflow-hidden md:min-h-[420px]">
            {dish.image ? (
              <Image
                src={dish.image}
                alt={dish.name}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 40vw"
              />
            ) : (
              <div className="font-display flex min-h-[280px] items-center justify-center p-8 text-center text-3xl text-[#c7ad78]/50 md:min-h-[420px]">
                {dish.name}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="pr-14 text-[10px] uppercase tracking-[0.28em] text-[#ff9900]">
              {dish.category}
            </p>
            <h2
              id="signature-dish-modal-title"
              className="font-display mt-4 pr-10 text-4xl leading-tight md:text-5xl"
            >
              {dish.name}
            </h2>
            <p className="mt-4 text-sm leading-7 text-white/60">
              {dish.fullDescription || dish.description}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-px border border-white/10 bg-white/10">
              <div className="bg-[#0d0d0b] p-4">
                <Flame className="h-4 w-4 text-[#ff9900]" />
                <p className="mt-2 text-[9px] uppercase tracking-[0.24em] text-[#c7ad78]">
                  Spice
                </p>
                <p className="mt-1 text-sm">
                  {dish.spiceLevel || (dish.isSpicy ? "Spicy" : "Ask our team")}
                </p>
              </div>
              <div className="bg-[#0d0d0b] p-4">
                <Info className="h-4 w-4 text-[#ff9900]" />
                <p className="mt-2 text-[9px] uppercase tracking-[0.24em] text-[#c7ad78]">
                  Allergens
                </p>
                <p className="mt-1 text-sm">{dish.allergens || "Ask our team"}</p>
              </div>
              <div className="col-span-2 bg-[#0d0d0b] p-4">
                <p className="text-[9px] uppercase tracking-[0.24em] text-[#c7ad78]">
                  Dietary
                </p>
                <p className="mt-2 text-sm">
                  {dish.veganOption === undefined
                    ? "Ask our team"
                    : dish.veganOption
                      ? "Vegan option available"
                      : "No vegan option"}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-xl text-[#c7ad78]">
                {formatPrice(dish.price)}
              </p>
              <button
                type="button"
                onClick={() => {
                  addItem({
                    id: String(dish.id),
                    name: dish.name,
                    price: dish.price,
                    image: dish.image ?? undefined,
                  });
                  onClose();
                }}
                className="inline-flex h-12 items-center justify-center gap-2 bg-[#ff9900] px-6 text-[10px] uppercase tracking-[0.28em] text-[#0d0d0b] hover:bg-white"
              >
                <Plus className="h-4 w-4" />
                Add to cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
