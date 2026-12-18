"use client";

import {
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  Clock3,
  MapPin,
  Phone,
  ChevronDown,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { fetchApi } from "@/lib/api";
import { getUserFriendlyErrorMessage } from "@/lib/errors";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const ROWS = [
  {
    icon: MapPin,
    label: "Address",
    lines: [
      "105 Rada Street, Legazpi Village",
      "Makati City, Metro Manila 1223",
    ],
  },
  {
    icon: Clock3,
    label: "Open daily",
    lines: [
      "11:00 – 23:00 (GMT+8)",
      "Kitchen closes 22:30",
      "Reservations recommended after 19:00",
    ],
  },
  {
    icon: Phone,
    label: "Phone",
    lines: ["+63 967 084 9492"],
    href: "tel:+639670849492",
  },
];

const MAPS_EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2305.484353774245!2d121.01712763874012!3d14.55633269259574!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3397c9a979cd3e25%3A0xbc2d72537ea5689e!2sSwagat%20at%20Rada!5e1!3m2!1sen!2sph!4v1797390412019!5m2!1sen!2sph";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

const PHONE_DISPLAY = "+63 967 084 9492";
const PHONE_HREF = "tel:+639670849492";

const SUBJECTS = [
  { value: "reservation", label: "Reservation" },
  { value: "private-event", label: "Private event" },
  { value: "banquet", label: "Banquet" },
  { value: "general", label: "General enquiry" },
];

const PHONE_LENGTH = 11;

type Key = "name" | "email" | "phone" | "subject" | "message";
const KEYS: Key[] = ["name", "email", "phone", "subject", "message"];

// One rule per field: return an error message, or undefined when valid.
const rules: Record<Key, (v: string) => string | undefined> = {
  name: (v) => (v.trim().length < 2 ? "Enter your full name." : undefined),
  email: (v) =>
    !v.trim()
      ? "Enter your email address."
      : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
        ? "Enter a valid email, like you@example.com."
        : undefined,
  // optional, but if filled it must be exactly 11 digits (non-digits are stripped as you type)
  phone: (v) =>
    v && v.length !== PHONE_LENGTH
      ? `Must be exactly ${PHONE_LENGTH} digits (${v.length} entered).`
      : undefined,
  subject: (v) => (v ? undefined : "Select a subject."),
  message: (v) =>
    v.trim().length < 10
      ? "Tell us a little more (at least 10 characters)."
      : undefined,
};

const EMPTY: Record<Key, string> = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const controlClass = (invalid: boolean, height = "h-12") =>
  `${height} w-full border bg-white/[0.04] px-4 text-[15px] text-white placeholder:text-white/30 transition-colors ` +
  `focus:border-[#ff9900] focus:bg-white/[0.07] focus:outline-none ` +
  (invalid ? "border-[#ff7a6b]" : "border-white/15 hover:border-white/35");

function Field({
  name,
  label,
  error,
  hint,
  optional,
  className = "",
  children,
}: {
  name: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label
          htmlFor={`contact-${name}`}
          className="text-[13px] font-medium text-white/80"
        >
          {label}
          {optional && (
            <span className="ml-2 text-xs font-normal text-white/35">
              optional
            </span>
          )}
        </label>
        {hint && (
          <span className="text-xs tabular-nums text-white/35">{hint}</span>
        )}
      </div>
      {children}
      <p
        id={`contact-${name}-error`}
        role={error ? "alert" : undefined}
        className={`mt-1.5 flex min-h-[1rem] items-start gap-1 text-[11px] leading-4 text-[#ff7a6b] ${error ? "" : "invisible"}`}
      >
        {error && (
          <>
            <AlertCircle className="mt-px h-3 w-3 shrink-0" />
            <span>{error}</span>
          </>
        )}
      </p>
    </div>
  );
}

export default function ContactPage() {
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = (key: Key, value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const err = (key: Key) =>
    touched[key] || attempted ? rules[key](values[key]) : undefined;

  // Props every input / select / textarea shares.
  const bind = (key: Key) => ({
    id: `contact-${key}`,
    name: key,
    value: values[key],
    disabled: submitting,
    onChange: (
      e: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => set(key, e.target.value),
    onBlur: () => setTouched((prev) => ({ ...prev, [key]: true })),
    "aria-invalid": !!err(key),
    "aria-describedby": `contact-${key}-error`,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setAttempted(true);
    const firstInvalid = KEYS.find((key) => rules[key](values[key]));
    if (firstInvalid)
      return void document.getElementById(`contact-${firstInvalid}`)?.focus();

    setSubmitting(true);
    setSubmitError(null);
    try {
      await fetchApi(`${API_URL}/api/inquiries`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
      setSubmitted(true);
    } catch (error) {
      const message = getUserFriendlyErrorMessage(
        error,
        "We couldn’t send your message. Please try again.",
      );
      setSubmitError(message);
      toast.error("Couldn’t send your message", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setValues(EMPTY);
    setTouched({});
    setAttempted(false);
    setSubmitted(false);
    setSubmitError(null);
  }

  return (
    <main className="pt-[100px]">
      <section className="mx-auto max-w-[1500px] px-5 py-14 md:px-10 md:py-20">
        <header className="grid items-end gap-6 lg:grid-cols-12">
          <h1 className="font-display text-[clamp(2.75rem,5.4vw,5rem)] font-semibold leading-[0.98] lg:col-span-7">
            Find us <span className="italic text-[#ff9900]">on Rada.</span>
          </h1>
          <p className="max-w-sm text-sm leading-6 text-white/60 lg:col-span-5 lg:justify-self-end">
            Two minutes from Greenbelt, in the middle of Legazpi Village. Walk
            in, or call ahead for a table.
          </p>
        </header>

        <div className="mt-10 grid gap-6 md:mt-14 lg:grid-cols-[380px_1fr]">
          {/* CONTACT INFORMATION */}
          <div className="flex flex-col border border-white/15">
            <ul className="divide-y divide-white/10">
              {ROWS.map(({ icon: Icon, label, lines, href }) => {
                const body = lines.map((line, i) => (
                  <span
                    key={line}
                    className={`block ${i === 0
                      ? "text-[15px] text-white"
                      : "text-sm text-white/55"
                      }`}
                  >
                    {line}
                  </span>
                ));

                return (
                  <li key={label} className="flex gap-4 p-6">

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0 text-[#ff9900]" />
                        <p className="font-display text-lg text-[#c7ad78]">
                          {label}
                        </p>
                      </div>

                      <div className="mt-1.5 space-y-0.5">
                        {href ? (
                          <a
                            href={href}
                            className="block transition-colors hover:text-[#ff9900]"
                          >
                            {body}
                          </a>
                        ) : (
                          body
                        )}
                      </div>

                      {/* Google Maps - Address only */}
                      {label === "Address" && (
                        <div className="mt-3 overflow-hidden border border-white/15">
                          <iframe
                            src={MAPS_EMBED_URL}
                            width="100%"
                            height="220"
                            style={{ border: 0 }}
                            allowFullScreen
                            loading="lazy"
                            referrerPolicy="strict-origin-when-cross-origin"
                            title="Swagat at Rada Google Maps Location"
                            className="block"
                          />
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* CONTACT FORM */}
          <form
            noValidate
            onSubmit={handleSubmit}
            className="grid grid-cols-6 gap-x-5 border border-white/15 p-6 md:p-10"
          >
            <p className="font-display col-span-6 mb-6 text-2xl text-[#c7ad78]">
              Send us a message
            </p>

            <Field
              name="name"
              label="Name"
              error={err("name")}
              className="col-span-6 sm:col-span-3"
            >
              <input
                {...bind("name")}
                type="text"
                autoComplete="name"
                className={controlClass(!!err("name"))}
              />
            </Field>

            <Field
              name="email"
              label="Email"
              error={err("email")}
              className="col-span-6 sm:col-span-3"
            >
              <input
                {...bind("email")}
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className={controlClass(!!err("email"))}
              />
            </Field>

            <Field
              name="phone"
              label="Phone"
              optional
              error={err("phone")}
              hint={
                values.phone ? `${values.phone.length}/${PHONE_LENGTH}` : undefined
              }
              className="col-span-6 sm:col-span-3"
            >
              <input
                {...bind("phone")}
                // strip anything that isn't a digit, including pasted spaces, dashes and "+"
                onChange={(e) =>
                  set(
                    "phone",
                    e.target.value.replace(/\D/g, "").slice(0, PHONE_LENGTH),
                  )
                }
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={PHONE_LENGTH}
                placeholder="09123456789"
                className={`${controlClass(!!err("phone"))} tabular-nums`}
              />
            </Field>

            <Field
              name="subject"
              label="Subject"
              error={err("subject")}
              className="col-span-6 sm:col-span-3"
            >
              <span className="relative block">
                <select
                  {...bind("subject")}
                  className={`${controlClass(!!err("subject"))} appearance-none pr-10 ${values.subject ? "" : "text-white/40"}`}
                >
                  <option value="" className="bg-[#0d0d0b]">
                    Select a subject
                  </option>
                  {SUBJECTS.map(({ value, label }) => (
                    <option key={value} value={value} className="bg-[#0d0d0b]">
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ff9900]" />
              </span>
            </Field>

            <Field
              name="message"
              label="Message"
              error={err("message")}
              className="col-span-6"
            >
              <textarea
                {...bind("message")}
                rows={4}
                placeholder="How can we help?"
                className={`${controlClass(!!err("message"), "")} resize-none py-3`}
              />
            </Field>

            {submitError && (
              <p className="col-span-6 flex items-start gap-2 text-sm text-[#ff7a6b]" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="col-span-6 mt-1 flex h-12 items-center justify-center gap-2 bg-[#ff9900] text-[15px] font-semibold text-[#0d0d0b] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? "Sending…" : "Send message"}
            </button>
          </form>
        </div>
      </section>

      <Dialog
        open={submitted}
        onOpenChange={(open) => {
          if (!open) reset();
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] border-white/15 bg-[#15130f] text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex flex-col items-center gap-3 text-center font-display text-2xl font-semibold">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ff9900]/15">
                <CheckCircle2
                  className="h-7 w-7 text-[#ff9900]"
                  aria-hidden="true"
                />
              </div>

              <span>
                Thank you, {values.name.trim().split(/\s+/)[0] || "there"}.
              </span>
            </DialogTitle>
            <DialogDescription className="text-sm leading-6 text-white/65">
              Your message has been received. Our team will be in touch using
              the contact details you provided.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-white/55">
            Need a table sooner? Call{" "}
            <a
              href={PHONE_HREF}
              className="text-[#c7ad78] underline underline-offset-4 hover:text-[#ff9900]"
            >
              {PHONE_DISPLAY}
            </a>
            .
          </p>

          <DialogFooter>
            <Button
              type="button"
              onClick={reset}
              className="w-full bg-[#ff9900] font-semibold text-[#0d0d0b] hover:bg-white"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}