"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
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

const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Swagat+at+Rada+105+Rada+Street+Legazpi+Village+Makati+City";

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

/* -------------------------------------------------------------------------
   Success state
   Rendered inside the same <main>/<section> as the form so it clears the
   fixed navbar, and focus moves to the heading so screen readers announce it.
   ------------------------------------------------------------------------- */
function SuccessView({
  values,
  onReset,
}: {
  values: Record<Key, string>;
  onReset: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);

  const firstName = values.name.trim().split(" ")[0];
  const subject =
    SUBJECTS.find((s) => s.value === values.subject)?.label ?? values.subject;

  const summary = [
    { label: "Subject", value: subject },
    { label: "Reply to", value: values.email.trim() },
    ...(values.phone ? [{ label: "Phone", value: values.phone }] : []),
  ];

  return (
    <main className="pt-[100px]">
      <style>{`
        @keyframes success-pop { from { transform: scale(.6); opacity: 0 } to { transform: scale(1); opacity: 1 } }
        @keyframes success-draw { to { stroke-dashoffset: 0 } }
        .success-pop { transform-box: fill-box; transform-origin: center; animation: success-pop .35s ease-out both }
        .success-check { stroke-dasharray: 1; stroke-dashoffset: 1; animation: success-draw .45s .25s ease-out forwards }
        @media (prefers-reduced-motion: reduce) {
          .success-pop { animation: none }
          .success-check { animation: none; stroke-dashoffset: 0 }
        }
      `}</style>

      <section className="mx-auto max-w-[1500px] px-5 py-14 md:px-10 md:py-20">
        <div className="grid items-center gap-12 lg:min-h-[60vh] lg:grid-cols-12 lg:gap-16">
          {/* Confirmation */}
          <div className="lg:col-span-7">
            <svg
              viewBox="0 0 64 64"
              className="h-16 w-16"
              role="img"
              aria-label="Message sent"
            >
              <circle
                className="success-pop"
                cx="32"
                cy="32"
                r="30"
                fill="#ff9900"
              />
              <path
                className="success-check"
                d="M20 33l8 8 16-17"
                fill="none"
                stroke="#0d0d0b"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
              />
            </svg>

            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-display mt-8 text-[clamp(2.75rem,6vw,5.5rem)] font-semibold leading-[0.98] focus:outline-none"
            >
              Thank you, {firstName}.
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-white/70">
              Your message is with our team. We’ll reply to{" "}
              <span className="break-all text-white">{values.email.trim()}</span>
              .
            </p>
            <p className="mt-3 max-w-lg text-base leading-7 text-white/50">
              Need a table sooner? Call us on{" "}
              <a
                href={PHONE_HREF}
                className="text-[#c7ad78] underline decoration-[#c7ad78]/40 underline-offset-4 transition-colors hover:text-[#ff9900] hover:decoration-[#ff9900]"
              >
                {PHONE_DISPLAY}
              </a>
              .
            </p>

            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/menu"
                className="group inline-flex h-12 items-center gap-2 bg-[#ff9900] px-7 text-[15px] font-semibold text-[#0d0d0b] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Explore the menu
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              <button
                type="button"
                onClick={onReset}
                className="h-12 border border-white/25 px-7 text-[15px] transition-colors hover:border-[#ff9900] hover:text-[#ff9900] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9900]"
              >
                Send another message
              </button>
            </div>
          </div>

          {/* Copy of what was sent */}
          <aside
            aria-label="Summary of your message"
            className="border border-white/15 lg:col-span-5"
          >
            <div className="border-b border-white/15 px-6 py-5">
              <p className="font-display text-xl text-[#c7ad78]">
                What you sent
              </p>
            </div>

            <dl className="divide-y divide-white/10">
              {summary.map(({ label, value }) => (
                <div
                  key={label}
                  className="grid grid-cols-[6rem_1fr] gap-4 px-6 py-4 text-sm"
                >
                  <dt className="text-white/45">{label}</dt>
                  <dd className="min-w-0 break-words text-white">{value}</dd>
                </div>
              ))}
              <div className="px-6 py-4 text-sm">
                <dt className="text-white/45">Message</dt>
                <dd className="mt-2 line-clamp-6 whitespace-pre-wrap break-words leading-6 text-white/85">
                  {values.message.trim()}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>
    </main>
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
      await fetchApi("/api/inquiries", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
      setSubmitted(true);
      toast.success("Message sent", {
        description: "We received your inquiry and will reply to your email.",
      });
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

  if (submitted) return <SuccessView values={values} onReset={reset} />;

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
                    className={`block ${i === 0 ? "text-[15px] text-white" : "text-sm text-white/55"}`}
                  >
                    {line}
                  </span>
                ));
                return (
                  <li key={label} className="flex gap-4 p-6">
                    <Icon className="mt-1 h-4 w-4 shrink-0 text-[#ff9900]" />
                    <div>
                      <p className="font-display text-lg text-[#c7ad78]">{label}</p>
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
                    </div>
                  </li>
                );
              })}
            </ul>

            <a
              href={MAPS_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-auto flex h-14 items-center justify-between border-t border-white/15 px-6 text-[15px] transition-colors hover:text-[#ff9900] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ff9900]"
            >
              Get directions
              <ArrowUpRight className="h-4 w-4 text-[#ff9900]" />
            </a>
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
    </main>
  );
}