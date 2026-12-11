"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, Check, LoaderCircle, ShoppingBag } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { createOrderFormData } from "@/lib/order-form-data";
import { useCart, type CartItem } from "../../components/cart-provider";
import CartMessage from "../../components/cart/CartMessage";
import CartRow from "../../components/cart/CartRow";
import CartStub, { StubRow } from "../../components/cart/CartStub";

const MIN_DISH_QUANTITY = 1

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

const fieldClass =
  "mt-2 h-12 w-full border border-white/15 bg-black/20 px-4 text-sm text-white outline-none transition-colors placeholder:text-white/35 focus:border-[#ff9900]";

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

  if (placed) {
    return (
      <main className="pt-[100px]">
        <section className="mx-auto max-w-[1500px] px-5 py-14 md:px-10 md:py-20">
          <h1 className="font-display text-[clamp(2.75rem,5.4vw,5rem)] font-semibold leading-[0.98]">
            Order <span className="italic text-[#ff9900]">received.</span>
          </h1>
          <div className="mt-10 grid overflow-hidden border border-white/15 lg:grid-cols-[1fr_380px]">
            <CartMessage
              icon={<span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#ff9900] text-[#0d0d0b]"><Check className="h-5 w-5" /></span>}
              title="Thank you."
              text={`Order ${placed.order_number} has been received. The restaurant will confirm your payment and any delivery fee shortly.`}
            />
            <CartStub title="Order summary" action={<Link href="/orders" className="flex h-12 w-full items-center justify-center bg-[#ff9900] text-sm font-semibold text-[#0d0d0b] hover:bg-white">View your orders</Link>}>
              {placed.items.map((item) => (
                <StubRow key={item.product_id} image={item.image_url || "/placeholder.svg"} label={`${item.quantity} × ${item.name}`} value={currency(item.subtotal)} />
              ))}
              <StubRow label="Subtotal" value={currency(placed.subtotal)} />
              {placed.discount_amount > 0 && <StubRow label="Discount" value={`−${currency(placed.discount_amount)}`} />}
              <StubRow label="VAT (12%)" value={currency(placed.vat_amount)} />
              <StubRow label="Service charge (10%)" value={currency(placed.service_charge)} />
              <StubRow label="Delivery fee" value={placed.delivery_fee_pending ? "Set by staff" : currency(placed.delivery_fee)} />
              <StubRow label="Estimated time" value={`${placed.estimated_delivery_minutes} min`} />
              <StubRow label="Payment reference" value={placed.payment_reference_number} />
              <StubRow label="Payment receipt" value="Uploaded" />
              <StubRow label="Total" value={currency(placed.total_amount)} large />
            </CartStub>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="pt-[100px]">
      <section className={`mx-auto max-w-[1500px] px-5 py-14 md:px-10 md:py-20 ${items.length > 0 ? "pb-36 lg:pb-20" : ""}`}>
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="font-display text-[clamp(2.75rem,5.4vw,5rem)] font-semibold leading-[0.98]">
              Your <span className="italic text-[#ff9900]">cart.</span>
            </h1>
            <p className="mt-4 text-sm text-white/55">Review your order, choose how to receive it, and confirm payment details. Minimum {MIN_DISH_QUANTITY} of each dish.</p>
          </div>
          {items.length > 0 && <p className="pb-2 text-sm text-white/55">{itemCount} {itemCount === 1 ? "item" : "items"}</p>}
        </header>

        {items.length === 0 ? (
          <div className="mt-10 border border-white/15">
            <CartMessage
              icon={<ShoppingBag className="h-8 w-8 text-[#ff9900]" />}
              title="Your cart is empty."
              text="Choose something from the kitchen and it will appear here."
            >
              <Link href="/menu" className="mt-8 inline-flex h-12 items-center self-start bg-[#ff9900] px-6 text-[15px] font-semibold text-[#0d0d0b] transition-colors hover:bg-white">
                Explore the menu
              </Link>
            </CartMessage>
          </div>
        ) : (
          <form onSubmit={placeOrder} className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-8">
              <section className="border border-white/15 px-5 md:px-8">
                <div className="flex items-center justify-between border-b border-white/10 py-5">
                  <h2 className="font-display text-2xl">Dishes</h2>
                  <Link href="/menu" className="text-sm text-white/60 transition-colors hover:text-[#ff9900]">Continue ordering</Link>
                </div>
                <ul className="divide-y divide-white/10">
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

              <section className="border border-white/15 p-5 md:p-8">
                <h2 className="font-display text-2xl">Delivery or pick-up *</h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {!deliveryOption && (
                    <p className="text-sm text-[#ff9900] sm:col-span-2">Please select how you want to receive this order.</p>
                  )}
                  {(["delivery", "pickup"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={deliveryOption === option}
                      onClick={() => setDeliveryOption(option)}
                      className={`border p-4 text-left transition-colors ${deliveryOption === option ? "border-[#ff9900] bg-[#ff9900]/10" : "border-white/15 hover:border-white/40"}`}
                    >
                      <span className="block font-semibold capitalize">{option === "pickup" ? "Pick-up" : "Delivery"}</span>
                      <span className="mt-1 block text-sm text-white/55">Estimated {option === "pickup" ? "20" : "45"} minutes</span>
                    </button>
                  ))}
                </div>

                <h2 className="mt-8 font-display text-2xl">
                  Contact and {deliveryOption === "delivery" ? "delivery" : deliveryOption === "pickup" ? "pick-up" : "fulfillment"} details
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm text-white/75">Full name *
                    <input className={fieldClass} autoComplete="name" required maxLength={100} value={details.name} onChange={(event) => updateDetails("name", event.target.value)} />
                  </label>
                  <label className="text-sm text-white/75">Email *
                    <input className={fieldClass} type="email" autoComplete="email" required maxLength={254} value={details.email} onChange={(event) => updateDetails("email", event.target.value)} />
                  </label>
                  <label className="text-sm text-white/75">Phone
                    <input className={fieldClass} type="tel" autoComplete="tel" required maxLength={30} value={details.phone} onChange={(event) => updateDetails("phone", event.target.value)} />
                  </label>
                  {deliveryOption === "delivery" && (
                    <>
                      <label className="text-sm text-white/75 sm:col-span-2">Delivery address *
                        <input className={fieldClass} autoComplete="street-address" required maxLength={255} value={details.address} onChange={(event) => updateDetails("address", event.target.value)} />
                      </label>
                      <label className="text-sm text-white/75">City *
                        <input className={fieldClass} autoComplete="address-level2" required maxLength={100} value={details.city} onChange={(event) => updateDetails("city", event.target.value)} />
                      </label>
                      <label className="text-sm text-white/75">ZIP code (optional)
                        <input className={fieldClass} autoComplete="postal-code" maxLength={20} value={details.zipCode} onChange={(event) => updateDetails("zipCode", event.target.value)} />
                      </label>
                    </>
                  )}
                  <label className="text-sm text-white/75 sm:col-span-2">Order notes (optional)
                    <textarea className={`${fieldClass} min-h-24 py-3`} maxLength={2000} value={details.notes} onChange={(event) => updateDetails("notes", event.target.value)} />
                  </label>
                </div>

                <h2 className="mt-8 font-display text-2xl">Payment method *</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {!paymentMethod && (
                    <p className="text-sm text-[#ff9900] sm:col-span-3">Please select a payment method.</p>
                  )}
                  {paymentOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={paymentMethod === option.value}
                      onClick={() => setPaymentMethod(option.value)}
                      className={`border p-4 text-left transition-colors ${paymentMethod === option.value ? "border-[#ff9900] bg-[#ff9900]/10" : "border-white/15 hover:border-white/40"}`}
                    >
                      <span className="block font-semibold">{option.label}</span>
                      <span className="mt-2 block text-xs leading-5 text-white/50">{option.detail}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm text-white/75">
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
                  <div className="text-sm text-white/75">
                    <label htmlFor="payment-receipt">Payment receipt *</label>
                    <input
                      ref={receiptInputRef}
                      id="payment-receipt"
                      className={fieldClass}
                      type="file"
                      accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                      required={!receiptFile}
                      onChange={handleReceiptChange}
                    />
                    <span className="mt-1 block text-xs text-white/45">PNG, JPG, or PDF; maximum 5 MB.</span>
                    {receiptFile && (
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#ff9900]">
                        <span className="truncate">{receiptFile.name}</span>
                        <button
                          type="button"
                          className="ml-2 underline"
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
              </section>
            </div>

            <CartStub
              title="Order summary"
              className="lg:sticky lg:top-24 lg:self-start"
              action={
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[#0d0d0b]/95 px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
                  <button
                    type="submit"
                    disabled={submitting || quoteLoading || !quote}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 bg-[#ff9900] text-[15px] font-semibold text-[#0d0d0b] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Placing order…</> : `Place order${quote ? ` — ${currency(quote.total_amount)}` : ""}`}
                  </button>
                  <p className="mt-3 text-center text-xs leading-5 text-white/40">
                    Payment remains pending until the restaurant confirms it. Delivery fees are set by staff.
                  </p>
                </div>
              }
            >
              {quoteLoading ? (
                <div className="space-y-3 py-3" role="status" aria-live="polite">
                  <div className="h-4 animate-pulse bg-white/10" />
                  <div className="h-4 w-4/5 animate-pulse bg-white/10" />
                  <div className="h-4 w-3/5 animate-pulse bg-white/10" />
                  <p className="text-xs text-white/45">Verifying current menu prices…</p>
                </div>
              ) : quote ? (
                <>
                  {quote.items.map((item) => (
                    <StubRow key={item.product_id} image={item.image_url || "/placeholder.svg"} label={`${item.quantity} × ${item.name}`} value={currency(item.subtotal)} />
                  ))}
                  <StubRow label="Subtotal" value={currency(quote.subtotal)} />
                  {quote.discount_amount > 0 && <StubRow label="Discount" value={`−${currency(quote.discount_amount)}`} />}
                  <StubRow label="VAT (12%)" value={currency(quote.vat_amount)} />
                  <StubRow label="Service charge (10%)" value={currency(quote.service_charge)} />
                  <StubRow
                    label="Delivery fee"
                    value={deliveryOption === "delivery" ? "Set by staff" : deliveryOption === "pickup" ? currency(quote.delivery_fee) : "Select fulfillment"}
                  />
                  <StubRow label="Estimated time" value={`${quote.estimated_delivery_minutes} min`} />
                  <StubRow label={deliveryOption === "delivery" ? "Current total*" : "Total"} value={currency(quote.total_amount)} large />
                  {quote.delivery_fee_pending && <p className="pt-2 text-xs leading-5 text-white/45">* Delivery fee is set by staff and may be added before fulfillment. The total will be updated before payment is confirmed.</p>}
                </>
              ) : (
                <div className="space-y-3 py-2">
                  <p className="text-sm leading-6 text-red-200">{quoteError || "Your verified order total is unavailable."}</p>
                  {quoteError?.startsWith("Sign in") ? (
                    <Link href="/login?redirect=/cart" className="inline-flex items-center gap-2 text-sm text-[#ff9900] hover:text-white">
                      Sign in to continue
                    </Link>
                  ) : (
                    <button type="button" onClick={() => setQuoteAttempt((attempt) => attempt + 1)} className="text-sm text-[#ff9900] hover:text-white">
                      Retry price check
                    </button>
                  )}
                </div>
              )}

            </CartStub>
          </form>
        )}

        {items.length > 0 && (
          <Link href="/menu" className="mt-8 inline-flex items-center gap-2 text-sm text-white/55 hover:text-[#ff9900]">
            <ArrowLeft className="h-4 w-4" /> Back to menu
          </Link>
        )}
      </section>
      <span className="sr-only">Items subtotal: {currency(subtotal)}</span>
    </main>
  );
}
