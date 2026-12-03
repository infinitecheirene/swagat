"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";

import { useCart } from "../cart-provider";

type AddToCartButtonProps = {
    id: string;
    name: string;
    price: number;
    image?: string;
};

export default function AddToCartButton({ id, name, price, image }: AddToCartButtonProps) {
    const { addItem } = useCart();
    const [added, setAdded] = useState(false);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const handleAdd = () => {
        addItem({ id, name, price, image });
        setAdded(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setAdded(false), 1800);
    };

    return (
        <>
            <button
                type="button"
                onClick={handleAdd}
                className={`inline-flex h-12 w-full items-center justify-center gap-2 px-7 text-xs font-semibold uppercase tracking-[0.14em] transition sm:w-auto sm:min-w-[200px] ${added
                        ? "bg-[#f3e8d6] text-[#120302]"
                        : "bg-[#ff9900] text-[#120302] hover:bg-[#f3e8d6]"
                    }`}
            >
                {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {added ? "Added to cart" : "Add to cart"}
            </button>

            <p role="status" aria-live="polite" className="sr-only">
                {added ? `${name} added to cart` : ""}
            </p>
        </>
    );
}