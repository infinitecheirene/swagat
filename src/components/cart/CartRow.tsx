import Image from "next/image";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartItem } from "../cart-provider";
import { MAX_DISH_QUANTITY, MIN_DISH_QUANTITY } from "@/lib/order-quantity";

export const peso = (amount: number) => `₱${amount.toLocaleString("en-PH")}`;

const stepButton =
  "flex h-full w-10 items-center justify-center transition-colors hover:text-[#ff9900] " +
  "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ff9900]";

export default function CartRow({
  item,
  onQuantity,
  onRemove,
}: {
  item: CartItem;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    // mobile: name + total on top, stepper + remove below. sm+: one row (see `order-*`).
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto_6rem_auto]">
      <div className="relative row-span-2 aspect-square overflow-hidden bg-white/5 sm:row-span-1">
        <Image
          src={item.image || "/placeholder.svg"}
          alt={item.name}
          fill
          sizes="(max-width: 640px) 56px, 72px"
          className="object-cover"
          unoptimized
        />
      </div>
      <div className="order-1 min-w-0 sm:order-2">
        <h2 className="font-display truncate text-xl md:text-2xl">
          {item.name}
        </h2>
        <p className="mt-1 text-sm tabular-nums text-white/45">
          {peso(item.price)} each
        </p>
        <p className="mt-1 text-xs text-white/40">Minimum {MIN_DISH_QUANTITY} per dish</p>
      </div>

      <div className="order-3 col-start-2 flex h-10 w-fit items-center border border-white/15 sm:order-3 sm:col-start-4">
        <button
          type="button"
          disabled={item.quantity <= MIN_DISH_QUANTITY}
          aria-label={`Decrease ${item.name} quantity`}
          onClick={() => onQuantity(item.quantity - 1)}
          className={stepButton}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span
          className="w-8 text-center text-sm tabular-nums"
          aria-live="polite"
        >
          {item.quantity}
        </span>
        <button
          type="button"
          disabled={item.quantity >= MAX_DISH_QUANTITY}
          aria-label={`Increase ${item.name} quantity`}
          onClick={() => onQuantity(item.quantity + 1)}
          className={stepButton}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="order-2 text-right text-base tabular-nums text-[#c7ad78] sm:order-4 sm:col-start-3">
        {peso(item.price * item.quantity)}
      </p>

      <button
        type="button"
        aria-label={`Remove ${item.name}`}
        onClick={onRemove}
        className="order-4 col-start-3 flex h-10 w-10 items-center justify-center justify-self-end border border-white/15 text-white/50 transition-colors hover:border-[#ff9900] hover:text-[#ff9900] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9900] sm:order-5 sm:col-start-5"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}
