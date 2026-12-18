"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Check, LoaderCircle, ShoppingBag, Store, Truck } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { createOrderFormData } from "@/lib/order-form-data";
import { useCart, type CartItem } from "../../components/cart-provider";
import CartRow from "../../components/cart/CartRow";

type DeliveryOption = "delivery" | "pickup";
type PaymentMethod = "card" | "qrph" | "bank_transfer";

type QuoteItem = {
  product_id: number;
  name: string;
  description: string | null;
  category: string | null;
  image_url: string | null;
  original_price: number;
  price: number;
  quantity: number;
  discount_amount: number;
  subtotal: number;
};

type OrderQuote = {
  delivery_option: DeliveryOption;
  estimated_delivery_minutes: number;
  delivery_fee_pending: boolean;
  items: QuoteItem[];
  subtotal: number;
  discount_amount: number;
  vat_amount: number;
  service_charge: number;
  delivery_fee: number;
  total_amount: number;
};

type OrderConfirmation = {
  order_number: string;
  payment_reference_number: string;
  delivery_option: DeliveryOption;
  estimated_delivery_minutes: number;
  delivery_fee_pending?: boolean;
  items: QuoteItem[];
  subtotal: number;
  discount_amount: number;
  vat_amount: number;
  service_charge: number;
  delivery_fee: number;
  total_amount: number;
};

type CustomerDetails = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
  notes: string;
};

const initialDetails: CustomerDetails = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  zipCode: "",
  notes: "",
};

/* Palette: maroon #240a08, raised #331412, cream #F4E6D0, saffron #E8A33D, amber-on-cream #8a4f0c */
const fieldClass =
  "mt-2 h-12 w-full rounded-lg border border-[#240a08]/25 bg-white/60 px-4 text-base text-[#240a08] outline-none transition-colors placeholder:text-[#240a08]/40 focus:border-[#8a4f0c] focus:ring-2 focus:ring-[#E8A33D]/50";
const labelClass = "text-sm font-medium text-[#240a08]";
const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#240a08] px-7 text-sm font-semibold text-[#F4E6D0] transition-colors hover:bg-[#5a1a14] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]";
const quietBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#240a08]/30 px-7 text-sm font-semibold text-[#240a08]/85 transition-colors hover:bg-[#240a08]/5 hover:text-[#240a08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8a4f0c]";
const choiceCard =
  "flex h-full items-start gap-4 rounded-xl border border-[#240a08]/25 bg-white/40 p-4 transition-colors hover:border-[#240a08]/60 peer-checked:border-[#240a08] peer-checked:bg-white peer-checked:ring-1 peer-checked:ring-[#240a08] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#8a4f0c]";

const paymentOptions: { value: PaymentMethod; label: string; detail: string }[] = [
  { value: "card", label: "Card", detail: "Payment will remain pending until confirmed." },
  { value: "qrph", label: "QRPh", detail: "Pay using a participating QRPh banking app." },
  { value: "bank_transfer", label: "Bank Transfer", detail: "Transfer instructions will be confirmed by the restaurant." },
];

const currency = (amount: number) => `₱${Number(amount || 0).toLocaleString("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`;

function productReferenceFromCartItem(item: CartItem): { product_id: number } | { product_slug: string } | null {
  const productId = Number(item.id);
  if (Number.isSafeInteger(productId) && productId > 0) return { product_id: productId };

  const slug = item.id
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return slug ? { product_slug: slug } : null;
}

function getProductReference(item: CartItem) {
  const reference = productReferenceFromCartItem(item);
  if (!reference) throw new Error(`${item.name} is unavailable for online ordering.`);
  return reference;
}

function firstApiError(data: { message?: string; errors?: Record<string, string[]> }) {
  const validationMessage = data.errors ? Object.values(data.errors).flat()[0] : null;
  return validationMessage || data.message || "Unable to place your order. Please try again.";
}

/* ------------------------------ presentation ------------------------------ */

function SectionHeading({ n, children }: { n: number; children: ReactNode }) {
  return (
    <span className="flex items-baseline gap-4 font-display text-2xl font-medium text-[#240a08]">
      <span aria-hidden="true" className="text-[#8a4f0c]">
        {n}
      </span>
      {children}
    </span>
  );
}

/* The order summary is a cream receipt: item rows, a dashed rule, then the total. */
function Receipt({
  title,
  className = "",
  action,
  children,
}: {
  title: string;
  className?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <aside className={`rounded-2xl bg-[#F4E6D0] p-6 text-[#240a08] md:p-7 ${className}`}>
      <h2 className="font-display text-2xl font-medium">{title}</h2>
      <div className="mt-5">{children}</div>
      {action && <div className="mt-6">{action}</div>}
    </aside>
  );
}

function ReceiptRow({
  label,
  value,
  image,
  large,
}: {
  label: string;
  value: string;
  image?: string;
  large?: boolean;
}) {
  if (large) {
    return (
      <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-dashed border-[#240a08]/35 pt-4">
        <dt className="font-medium">{label}</dt>
        <dd className="font-display text-3xl">{value}</dd>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
      <dt className={`flex min-w-0 items-center gap-3 ${image ? "text-[#240a08]" : "text-[#240a08]/70"}`}>
        {image && (
          // Plain img: product images can come from any host, so next/image domains are not assumed.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-11 w-11 shrink-0 rounded-md object-cover" />
        )}
        <span className="min-w-0">{label}</span>
      </dt>
      <dd className="max-w-[55%] shrink-0 break-words text-right font-medium">{value}</dd>
    </div>
  );
}

export default function CartPage() {
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [paymentReferenceNumber, setPaymentReferenceNumber] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const [details, setDetails] = useState<CustomerDetails>(initialDetails);
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<OrderConfirmation | null>(null);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user_data");
      if (!savedUser) return;

      const user = JSON.parse(savedUser) as {
        name?: string;
        email?: string;
        phone?: string;
        address?: string;
        city?: string;
        zip_code?: string;
      };

      setDetails((current) => ({
        ...current,
        name: current.name || user.name || "",
        email: current.email || user.email || "",
        phone: current.phone || user.phone || "",
        address: current.address || user.address || "",
        city: current.city || user.city || "",
        zipCode: current.zipCode || user.zip_code || "",
      }));
    } catch (error) {
      console.error("Could not load saved checkout details:", error);
    }
  }, []);

  useEffect(() => {
    if (!deliveryOption) {
      setQuote(null);
      setQuoteError(null);
      setQuoteLoading(false);
      return;
    }

    if (items.length === 0) {
      setQuote(null);
      setQuoteError(null);
      setQuoteLoading(false);
      return;
    }

    const invalidItem = items.find((item) => productReferenceFromCartItem(item) === null);
    if (invalidItem) {
      setQuote(null);
      setQuoteError(`${invalidItem.name} is no longer available for online ordering. Please remove it and choose a menu item again.`);
      setQuoteLoading(false);
      return;
    }

    const token = localStorage.getItem("auth_token");
    if (!token) {
      setQuote(null);
      setQuoteError("Sign in to verify current menu prices and review your order.");
      setQuoteLoading(false);
      return;
    }

    const controller = new AbortController();
    const loadQuote = async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      setQuote(null);

      try {
        const response = await fetch("/api/orders/quote", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            delivery_option: deliveryOption,
            items: items.map((item) => ({
              ...getProductReference(item),
              quantity: item.quantity,
            })),
          }),
          signal: controller.signal,
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(firstApiError(result));
        }

        setQuote(result.data as OrderQuote);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Could not retrieve checkout quote:", error);
        setQuoteError(error instanceof Error ? error.message : "Unable to verify current menu prices.");
      } finally {
        if (!controller.signal.aborted) setQuoteLoading(false);
      }
    };

    void loadQuote();
    return () => controller.abort();
  }, [deliveryOption, items, quoteAttempt]);

  const updateDetails = (field: keyof CustomerDetails, value: string) => {
    setDetails((current) => ({ ...current, [field]: value }));
  };

  const handleReceiptChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();
    const allowedFile = ["image/jpeg", "image/png", "application/pdf"].includes(file.type)
      || ["jpg", "jpeg", "png", "pdf"].includes(extension || "");

    if (file.size > 5 * 1024 * 1024 || !allowedFile) {
      toast.error("Choose a PNG, JPG, or PDF receipt no larger than 5 MB.");
      event.target.value = "";
      return;
    }

    setReceiptFile(file);
  };

  const placeOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!deliveryOption) {
      toast.error("Select delivery or pick-up.");
      return;
    }

    if (!details.name.trim() || details.name.trim().length < 2) {
      toast.error("Enter the customer's full name.");
      return;
    }

    if (!details.email.trim()) {
      toast.error("Enter an email address.");
      return;
    }

    if (!details.phone.trim()) {
      toast.error("Enter a phone number.");
      return;
    }

    if (deliveryOption === "delivery" && !details.address.trim()) {
      toast.error("Enter the delivery address.");
      return;
    }

    if (deliveryOption === "delivery" && !details.city.trim()) {
      toast.error("Enter the city.");
      return;
    }

    if (!paymentMethod) {
      toast.error("Select a payment method.");
      return;
    }

    if (!paymentReferenceNumber.trim()) {
      toast.error("Enter the payment reference number.");
      return;
    }

    if (!receiptFile) {
      toast.error("Attach the payment receipt.");
      return;
    }

    if (!quote || quoteLoading || items.length === 0) {
      toast.error("Please wait for your verified order summary before placing the order.");
      return;
    }

    const token = localStorage.getItem("auth_token");
    if (!token) {
      toast.error("Please sign in before placing an order.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = createOrderFormData({
        items: items.map((item) => ({
          ...getProductReference(item),
          quantity: item.quantity,
        })),
        delivery_option: deliveryOption,
        delivery_address: deliveryOption === "delivery" ? details.address : null,
        delivery_city: deliveryOption === "delivery" ? details.city : null,
        delivery_zip_code: deliveryOption === "delivery" ? details.zipCode : null,
        customer_name: details.name,
        customer_email: details.email,
        customer_phone: details.phone,
        payment_method: paymentMethod,
        payment_reference_number: paymentReferenceNumber.trim(),
        notes: details.notes || null,
      }, receiptFile);

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(firstApiError(result));
      }

      const order = result.data.order as OrderConfirmation;
      setPlaced(order);
      clearCart();
      toast.success(`Order ${order.order_number} placed. Payment is pending confirmation.`);
    } catch (error) {
      console.error("Order submission failed:", error);
      toast.error(error instanceof Error ? error.message : "Unable to place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const pageCls = "min-h-screen bg-[#240a08] pt-[100px] text-[#F4E6D0]";

  /* ---------- order placed ---------- */

  if (placed) {
    return (
      <main className={pageCls}>
        <section className="mx-auto max-w-[1400px] px-5 py-14 md:px-10 md:py-20">
          <h1 className="font-display text-[clamp(2.75rem,6vw,5.5rem)] font-medium leading-[0.98] tracking-tight">
            Order <span className="italic text-[#E8A33D]">received.</span>
          </h1>

          <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
            <div className="mx-auto w-full max-w-md rounded-t-[999px] bg-[#F4E6D0] px-8 pb-10 pt-24 text-center text-[#240a08] lg:mx-0">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#240a08] text-[#F4E6D0]">
                <Check className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-display text-3xl font-medium">Thank you.</h2>
              <p className="mt-3 text-sm leading-6 text-[#240a08]/75">
                Order {placed.order_number} has been received. The restaurant will confirm your payment and any delivery fee shortly.
              </p>
              <div className="mt-8 flex flex-col gap-3">
                <Link href="/orders" className={primaryBtn}>
                  View your orders
                </Link>
                <Link href="/menu" className={quietBtn}>
                  Back to menu
                </Link>
              </div>
            </div>

            <Receipt title="Order summary">
              <dl>
                {placed.items.map((item) => (
                  <ReceiptRow
                    key={item.product_id}
                    image={item.image_url || "/placeholder.svg"}
                    label={`${item.quantity} × ${item.name}`}
                    value={currency(item.subtotal)}
                  />
                ))}
                <div className="mt-3 border-t border-[#240a08]/15 pt-3">
                  <ReceiptRow label="Subtotal" value={currency(placed.subtotal)} />
                  {placed.discount_amount > 0 && <ReceiptRow label="Discount" value={`−${currency(placed.discount_amount)}`} />}
                  <ReceiptRow label="VAT (12%)" value={currency(placed.vat_amount)} />
                  <ReceiptRow label="Service charge (10%)" value={currency(placed.service_charge)} />
                  <ReceiptRow label="Delivery fee" value={placed.delivery_fee_pending ? "Set by staff" : currency(placed.delivery_fee)} />
                  <ReceiptRow label="Estimated time" value={`${placed.estimated_delivery_minutes} min`} />
                  <ReceiptRow label="Payment reference" value={placed.payment_reference_number} />
                  <ReceiptRow label="Payment receipt" value="Uploaded" />
                </div>
                <ReceiptRow label="Total" value={currency(placed.total_amount)} large />
              </dl>
            </Receipt>
          </div>
        </section>
      </main>
    );
  }

  /* ---------- cart and checkout ---------- */

  return (
    <main className={pageCls}>
      <section className={`mx-auto max-w-[1400px] px-5 py-10 md:px-10 ${items.length > 0 ? "pb-36 xl:pb-20" : ""}`}>
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-[clamp(2.75rem,6vw,5.5rem)] font-medium leading-[0.98] tracking-tight">
              Your <span className="italic text-[#E8A33D]">cart.</span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[#F4E6D0]/75">
              Review your order, choose how to receive it, and confirm payment details.
            </p>
          </div>
          {items.length > 0 && (
            <p className="pb-2 text-[#F4E6D0]/65">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          )}
        </header>

        {items.length === 0 ? (
          <div className="mx-auto mt-14 max-w-md rounded-t-[999px] border border-[#E8A33D]/50 bg-[#331412] px-8 pb-12 pt-28 text-center">
            <ShoppingBag className="mx-auto h-9 w-9 text-[#E8A33D]" aria-hidden="true" />
            <h2 className="mt-5 font-display text-3xl font-medium">Your cart is empty.</h2>
            <p className="mx-auto mt-3 max-w-xs leading-relaxed text-[#F4E6D0]/70">
              Choose something from the kitchen and it will appear here.
            </p>
            <Link
              href="/menu"
              className="mt-8 inline-flex h-12 items-center rounded-full bg-[#E8A33D] px-7 text-sm font-semibold text-[#240a08] transition-colors hover:bg-[#F4E6D0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
            >
              Explore the menu
            </Link>
          </div>
        ) : (
          <form onSubmit={placeOrder} className="mt-12 grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-14">
            <div className="min-w-0 space-y-8">
              {/* 1. Dishes */}
              <section className="rounded-2xl border border-[#F4E6D0]/15 bg-[#331412] px-5 md:px-8">
                <div className="flex items-center justify-between border-b border-[#F4E6D0]/10 py-5">
                  <h2 className="flex items-baseline gap-4 font-display text-2xl font-medium">
                    <span aria-hidden="true" className="text-[#E8A33D]">1</span>
                    Dishes
                  </h2>
                  <Link href="/menu" className="text-sm text-[#F4E6D0]/65 underline-offset-2 transition-colors hover:text-[#E8A33D] hover:underline">
                    Continue ordering
                  </Link>
                </div>
                <ul className="divide-y divide-[#F4E6D0]/10">
                  {items.map((item) => (
                    <CartRow
                      key={item.id}
                      item={item}
                      onQuantity={(quantity) => updateQuantity(item.id, quantity)}
                      onRemove={() => removeItem(item.id)}
                    />
                  ))}
                </ul>
              </section>

              {/* 2 to 4. Fulfillment, details, payment on one cream sheet. */}
              <div className="divide-y divide-[#240a08]/15 rounded-2xl bg-[#F4E6D0] px-5 text-[#240a08] md:px-8">
                <fieldset className="min-w-0 py-8 md:py-10">
                  <legend className="mb-5 p-0">
                    <SectionHeading n={2}>Delivery or pick-up *</SectionHeading>
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(["delivery", "pickup"] as const).map((option) => {
                      const Icon = option === "pickup" ? Store : Truck;
                      return (
                        <label key={option} className="cursor-pointer">
                          <input
                            type="radio"
                            name="delivery_option"
                            value={option}
                            checked={deliveryOption === option}
                            onChange={() => setDeliveryOption(option)}
                            className="peer sr-only"
                          />
                          <span className={choiceCard}>
                            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-[#8a4f0c]" aria-hidden="true" />
                            <span>
                              <span className="block font-display text-xl">{option === "pickup" ? "Pick-up" : "Delivery"}</span>
                              <span className="mt-1 block text-sm text-[#240a08]/65">
                                Estimated {option === "pickup" ? "20" : "45"} minutes
                              </span>
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {!deliveryOption && (
                    <p className="mt-3 text-sm text-[#8a4f0c]">Please select how you want to receive this order.</p>
                  )}
                </fieldset>

                <section className="py-8 md:py-10">
                  <h2 className="mb-5">
                    <SectionHeading n={3}>
                      Contact and {deliveryOption === "delivery" ? "delivery" : deliveryOption === "pickup" ? "pick-up" : "fulfillment"} details
                    </SectionHeading>
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>Full name *
                      <input className={fieldClass} autoComplete="name" required maxLength={100} value={details.name} onChange={(event) => updateDetails("name", event.target.value)} />
                    </label>
                    <label className={labelClass}>Email *
                      <input className={fieldClass} type="email" autoComplete="email" required maxLength={254} value={details.email} onChange={(event) => updateDetails("email", event.target.value)} />
                    </label>
                    <label className={labelClass}>Phone *
                      <input className={fieldClass} type="tel" autoComplete="tel" required maxLength={30} value={details.phone} onChange={(event) => updateDetails("phone", event.target.value)} />
                    </label>
                    {deliveryOption === "delivery" && (
                      <>
                        <label className={`${labelClass} sm:col-span-2`}>Delivery address *
                          <input className={fieldClass} autoComplete="street-address" required maxLength={255} value={details.address} onChange={(event) => updateDetails("address", event.target.value)} />
                        </label>
                        <label className={labelClass}>City *
                          <input className={fieldClass} autoComplete="address-level2" required maxLength={100} value={details.city} onChange={(event) => updateDetails("city", event.target.value)} />
                        </label>
                        <label className={labelClass}>ZIP code (optional)
                          <input className={fieldClass} autoComplete="postal-code" maxLength={20} value={details.zipCode} onChange={(event) => updateDetails("zipCode", event.target.value)} />
                        </label>
                      </>
                    )}
                    <label className={`${labelClass} sm:col-span-2`}>Order notes (optional)
                      <textarea className={`${fieldClass} min-h-24 py-3`} maxLength={2000} value={details.notes} onChange={(event) => updateDetails("notes", event.target.value)} />
                    </label>
                  </div>
                </section>

                <fieldset className="min-w-0 py-8">
                  <legend className="mt-5">
                    <SectionHeading n={4}>Payment method *</SectionHeading>
                  </legend>
                  <div className="grid gap-3 md:grid-cols-3">
                    {paymentOptions.map((option) => (
                      <label key={option.value} className="cursor-pointer">
                        <input
                          type="radio"
                          name="payment_method"
                          value={option.value}
                          checked={paymentMethod === option.value}
                          onChange={() => setPaymentMethod(option.value)}
                          className="peer sr-only"
                        />
                        <span className={choiceCard}>
                          <span>
                            <span className="block font-display text-xl">{option.label}</span>
                            <span className="mt-1.5 block text-xs leading-5 text-[#240a08]/65">{option.detail}</span>
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {!paymentMethod && (
                    <p className="mt-3 text-sm text-[#8a4f0c]">Please select a payment method.</p>
                  )}

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>
                      Payment reference number *
                      <input
                        className={fieldClass}
                        required
                        maxLength={100}
                        autoComplete="off"
                        value={paymentReferenceNumber}
                        onChange={(event) => setPaymentReferenceNumber(event.target.value)}
                      />
                    </label>
                    <div className="min-w-0">
                      <label htmlFor="payment-receipt" className={labelClass}>Payment receipt *</label>
                      <input
                        ref={receiptInputRef}
                        id="payment-receipt"
                        className={`${fieldClass} h-auto py-2 text-sm file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#240a08] file:px-4 file:py-2 file:text-sm file:font-medium file:text-[#F4E6D0]`}
                        type="file"
                        accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                        required={!receiptFile}
                        onChange={handleReceiptChange}
                      />
                      <span className="mt-1.5 block text-xs text-[#240a08]/60">PNG, JPG, or PDF; maximum 5 MB.</span>
                      {receiptFile && (
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs font-medium text-[#8a4f0c]">
                          <span className="truncate">{receiptFile.name}</span>
                          <button
                            type="button"
                            className="ml-2 underline underline-offset-2 hover:text-[#240a08]"
                            onClick={() => {
                              setReceiptFile(null);
                              if (receiptInputRef.current) receiptInputRef.current.value = "";
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </fieldset>
              </div>
            </div>

            <Receipt
              title="Order summary"
              className="mx-auto w-full max-w-2xl xl:mx-0 xl:max-w-none xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:self-start xl:overflow-y-auto"
              action={
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#F4E6D0]/15 bg-[#240a08]/95 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md xl:static xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none xl:backdrop-blur-none">
                  <button
                    type="submit"
                    disabled={submitting || quoteLoading || !quote}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#E8A33D] text-[15px] font-semibold text-[#240a08] transition-colors hover:bg-[#F4E6D0] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D] xl:bg-[#240a08] xl:text-[#F4E6D0] xl:hover:bg-[#5a1a14] xl:focus-visible:outline-[#8a4f0c]"
                  >
                    {submitting ? <><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Placing order…</> : `Place order${quote ? ` — ${currency(quote.total_amount)}` : ""}`}
                  </button>
                  <p className="mt-3 text-center text-xs leading-5 text-[#F4E6D0]/60 xl:text-[#240a08]/60">
                    Payment remains pending until the restaurant confirms it. Delivery fees are set by staff.
                  </p>
                </div>
              }
            >
              {quoteLoading ? (
                <div className="space-y-3 py-3" role="status" aria-live="polite">
                  <div className="h-4 animate-pulse rounded bg-[#240a08]/10" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-[#240a08]/10" />
                  <div className="h-4 w-3/5 animate-pulse rounded bg-[#240a08]/10" />
                  <p className="text-xs text-[#240a08]/60">Verifying current menu prices…</p>
                </div>
              ) : quote ? (
                <dl>
                  {quote.items.map((item) => (
                    <ReceiptRow
                      key={item.product_id}
                      image={item.image_url || "/placeholder.svg"}
                      label={`${item.quantity} × ${item.name}`}
                      value={currency(item.subtotal)}
                    />
                  ))}
                  <div className="mt-3 border-t border-[#240a08]/15 pt-3">
                    <ReceiptRow label="Subtotal" value={currency(quote.subtotal)} />
                    {quote.discount_amount > 0 && <ReceiptRow label="Discount" value={`−${currency(quote.discount_amount)}`} />}
                    <ReceiptRow label="VAT (12%)" value={currency(quote.vat_amount)} />
                    <ReceiptRow label="Service charge (10%)" value={currency(quote.service_charge)} />
                    <ReceiptRow
                      label="Delivery fee"
                      value={deliveryOption === "delivery" ? "Set by staff" : deliveryOption === "pickup" ? currency(quote.delivery_fee) : "Select fulfillment"}
                    />
                    <ReceiptRow label="Estimated time" value={`${quote.estimated_delivery_minutes} min`} />
                  </div>
                  <ReceiptRow label={deliveryOption === "delivery" ? "Current total*" : "Total"} value={currency(quote.total_amount)} large />
                  {quote.delivery_fee_pending && (
                    <p className="pt-3 text-xs leading-5 text-[#240a08]/65">
                      * Delivery fee is set by staff and may be added before fulfillment. The total will be updated before payment is confirmed.
                    </p>
                  )}
                </dl>
              ) : (
                <div className="space-y-3 py-2">
                  {deliveryOption ? (
                    <p role="alert" className="text-sm leading-6 text-red-800">
                      {quoteError || "Your verified order total is unavailable."}
                    </p>
                  ) : (
                    <p className="text-sm leading-6 text-[#240a08]/70">
                      Choose delivery or pick-up and we will verify current prices and show your total here.
                    </p>
                  )}
                  {deliveryOption && (quoteError?.startsWith("Sign in") ? (
                    <Link href="/login?redirect=/cart" className="inline-flex items-center gap-2 text-sm font-medium text-[#8a4f0c] underline underline-offset-2 hover:text-[#240a08]">
                      Sign in to continue
                    </Link>
                  ) : (
                    <button type="button" onClick={() => setQuoteAttempt((attempt) => attempt + 1)} className="text-sm font-medium text-[#8a4f0c] underline underline-offset-2 hover:text-[#240a08]">
                      Retry price check
                    </button>
                  ))}
                </div>
              )}
            </Receipt>
          </form>
        )}

        {items.length > 0 && (
          <Link href="/menu" className="mt-10 inline-flex items-center gap-2 text-sm text-[#F4E6D0]/65 underline-offset-2 hover:text-[#E8A33D] hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to menu
          </Link>
        )}
      </section>
      <span className="sr-only">Items subtotal: {currency(subtotal)}</span>
    </main>
  );
}