"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Download } from "lucide-react";

const ROUTES = {
  order: "/menu",
  menu: "/menu",
  book: "/reservations",
};

const INFO = {
  address: "105 Rada Street, Legazpi Village, Makati",
  hours: "11:00 to 23:00, daily",
  phone: "+63 967 084 9492",
  phoneHref: "tel:+639670849492",
  email: "swagatinrada@gmail.com",
  facebook: "https://www.facebook.com/swagatatrada/",
  instagram: "https://www.instagram.com/swagatrada",
  maps: "https://www.google.com/maps/search/?api=1&query=Swagat+at+Rada+105+Rada+Street+Legazpi+Village+Makati",
};

/**
 * Browsers only allow the native install dialog after a user gesture, so a
 * truly silent install is impossible. With AUTO_INSTALL on, the native dialog
 * opens on the visitor's first tap/click anywhere on the page (once the
 * browser says the app is installable). Set to false to require the button.
 */
const AUTO_INSTALL = true;
const DISMISS_KEY = "swagat-install-dismissed-at";
const DISMISS_DAYS = 7;

type Action = { label: string; href: string; external?: boolean };
type Msg = {
  id: number;
  from: "bot" | "user";
  text: string;
  time: string;
  actions?: Action[];
};
type Intent =
  | "order"
  | "book"
  | "menu"
  | "hours"
  | "contact"
  | "browsing"
  | "greeting";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type InstallPlatform = "ios" | "android" | "desktop";

const OPTIONS: { intent: Intent; label: string }[] = [
  { intent: "order", label: "Order Online" },
  { intent: "book", label: "Book a Table" },
  { intent: "menu", label: "View Menu" },
  { intent: "hours", label: "Hours & Location" },
  { intent: "contact", label: "Contact Us" },
  { intent: "browsing", label: "Just Browsing" },
];

const REPLIES: Record<Intent, { text: string; actions?: Action[] }> = {
  greeting: {
    text: "Welcome to Swagat at Rada 🙏\nFlavours rooted in tradition, served in the heart of Makati.\n\nWhat can I help you with today?",
  },
  order: {
    text: "You can order straight from our menu online. Pick your dishes, check out, and we'll take it from there.",
    actions: [{ label: "Start your order", href: ROUTES.order }],
  },
  book: {
    text: "We'd love to host you. Reserve a table online, or call us if you have a big group.",
    actions: [
      { label: "Book a table", href: ROUTES.book },
      { label: `Call ${INFO.phone}`, href: INFO.phoneHref },
    ],
  },
  menu: {
    text: "Our menu is rooted in classic Indian kitchen recipes. Have a look and see what you fancy.",
    actions: [{ label: "Open the menu", href: ROUTES.menu }],
  },
  hours: {
    text: `We're open ${INFO.hours}.\n\nFind us at ${INFO.address}.`,
    actions: [{ label: "Open in Maps", href: INFO.maps, external: true }],
  },
  contact: {
    text: `Reach us any time:\n${INFO.phone}\n${INFO.email}`,
    actions: [
      { label: "Call us", href: INFO.phoneHref },
      { label: "Send an email", href: `mailto:${INFO.email}` },
      { label: "Message on Facebook", href: INFO.facebook, external: true },
      { label: "Follow on Instagram", href: INFO.instagram, external: true },
    ],
  },
  browsing: {
    text: "No problem, take your time. I'm right here if you have questions.",
  },
};

const FALLBACK = {
  text: `I'm not sure about that one. You can pick an option below, or call us on ${INFO.phone} and we'll help right away.`,
  actions: [{ label: "Call us", href: INFO.phoneHref }] as Action[],
};

function detectIntent(input: string): Intent | null {
  const t = input.toLowerCase();
  if (/\b(hi|hello|hey|kamusta|namaste)\b/.test(t)) return "greeting";
  if (/(order|deliver|pick ?up|take ?out|takeaway)/.test(t)) return "order";
  if (/(book|reserv|table|seat|group|party)/.test(t)) return "book";
  if (/(menu|food|dish|veg|curry|biryani|naan|price)/.test(t)) return "menu";
  if (
    /(hour|open|close|when|where|address|locat|map|direction|parking)/.test(t)
  )
    return "hours";
  if (/(phone|call|contact|email|number|facebook|instagram|tiktok)/.test(t))
    return "contact";
  if (/(browse|browsing|just looking)/.test(t)) return "browsing";
  return null;
}

const now = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Boolean(at) && Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function rememberDismissal() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    /* storage unavailable, ignore */
  }
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installPlatform, setInstallPlatform] =
    useState<InstallPlatform>("desktop");
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(true); // true until we've checked storage (avoids a flash)
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");

  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const installRef = useRef<BeforeInstallPromptEvent | null>(null);

  // Platform detection, install state, and capture of the browser's install event
  useEffect(() => {
    const isAppleMobile =
      /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const platform: InstallPlatform = isAppleMobile
      ? "ios"
      : /Android/i.test(navigator.userAgent)
        ? "android"
        : "desktop";
    setInstallPlatform(platform);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setInstalled(standalone);
    setDismissed(recentlyDismissed());
    setShowInstallHelp(platform === "ios");

    // The event may have fired before React hydrated; pick up a stashed copy
    // (see the optional inline script note) if there is one.
    const early = (window as Window & { __deferredInstall?: Event })
      .__deferredInstall;
    if (early) {
      installRef.current = early as BeforeInstallPromptEvent;
      setInstallPrompt(installRef.current);
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      installRef.current = event as BeforeInstallPromptEvent;
      setInstallPrompt(installRef.current);
    };
    const onInstalled = () => {
      installRef.current = null;
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const runInstall = useCallback(async () => {
    const evt = installRef.current;
    if (!evt) return;
    installRef.current = null; // a prompt event can only be used once
    setInstallPrompt(null);
    try {
      await evt.prompt();
      const choice = await evt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      } else {
        rememberDismissal();
        setDismissed(true);
      }
    } catch (error) {
      console.error("Could not open the app install prompt:", error);
    }
  }, []);

  // Automatic install: open the native dialog on the first click/tap/keypress
  useEffect(() => {
    if (!AUTO_INSTALL || !installPrompt || installed || dismissed) return;

    const onGesture = (e: Event) => {
      const target = e.target as Element | null;
      // Let the banner's own buttons behave normally
      if (target?.closest?.("[data-install-ui]")) return;
      cleanup();
      void runInstall();
    };
    const cleanup = () => {
      window.removeEventListener("click", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
    };

    window.addEventListener("click", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
    return cleanup;
  }, [installPrompt, installed, dismissed, runInstall]);

  const push = (m: Omit<Msg, "id" | "time">) =>
    setMessages((prev) => [
      ...prev,
      { ...m, id: nextId.current++, time: now() },
    ]);

  // Greeting on first open (created client-side to avoid hydration mismatch)
  useEffect(() => {
    if (open && messages.length === 0) {
      push({ from: "bot", text: REPLIES.greeting.text });
    }
    if (open) inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep the latest message in view
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  // Escape closes the panel
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const respond = (userText: string, intent: Intent | null) => {
    push({ from: "user", text: userText });
    setTyping(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const r = intent ? REPLIES[intent] : FALLBACK;
      push({ from: "bot", text: r.text, actions: r.actions });
      setTyping(false);
    }, 650);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || typing) return;
    setDraft("");
    respond(text, detectIntent(text));
  };

  const dismissInstall = () => {
    rememberDismissal();
    setDismissed(true);
  };

  const onInstallClick = () => {
    if (installPlatform === "ios" || !installRef.current) {
      setShowInstallHelp(true);
      return;
    }
    void runInstall();
  };

  // Only show the banner when installing is actually possible:
  // iOS always (manual steps), others only once the browser offers the prompt.
  const canInstall = installPlatform === "ios" || installPrompt !== null;
  const showBanner = !open && !installed && !dismissed && canInstall;

  const last = messages[messages.length - 1];
  const showOptions = !typing && last?.from === "bot";

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label="Swagat at Rada assistant"
          className="fixed bottom-24 right-3 z-50 flex h-[min(36rem,calc(100dvh-8rem))] w-[min(23rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14130F] shadow-2xl shadow-black/60 sm:right-5"
        >
          {/* Header */}
          <header className="flex items-center gap-3 border-b border-white/10 bg-[#1D1B14] px-4 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8A33D] font-[family-name:--font-lora] text-lg font-semibold text-[#14130F]">
              S
            </div>
            <div className="flex-1">
              <p className="font-[family-name:--font-lora] text-base font-semibold leading-tight text-white">
                Swagat Assistant
              </p>
              <p className="flex items-center gap-1.5 text-xs text-white/60">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Online
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#E8A33D]"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </header>

          {/* Messages */}
          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.from === "user"
                      ? "rounded-br-sm bg-[#E8A33D] text-[#14130F]"
                      : "rounded-bl-sm bg-[#25231B] text-white"
                  }`}
                >
                  <p className="whitespace-pre-line">{m.text}</p>

                  {m.actions && (
                    <div className="mt-3 flex flex-col gap-2">
                      {m.actions.map((a) => (
                        <a
                          key={a.label}
                          href={a.href}
                          {...(a.external
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                          className="rounded-lg bg-[#E8A33D] px-3 py-2 text-center text-sm font-semibold text-[#14130F] transition-colors hover:bg-[#F2B658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                          {a.label}
                        </a>
                      ))}
                    </div>
                  )}

                  <p
                    className={`mt-1 text-[11px] ${
                      m.from === "user" ? "text-[#14130F]/60" : "text-white/40"
                    }`}
                  >
                    {m.time}
                  </p>
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div
                  className="flex gap-1 rounded-2xl rounded-bl-sm bg-[#25231B] px-4 py-3"
                  aria-label="Assistant is typing"
                >
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/50 motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 120}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {showOptions && (
              <div className="pt-1">
                <p className="mb-2 text-center text-xs text-white/50">
                  Choose an option:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {OPTIONS.map((o) => (
                    <button
                      key={o.intent}
                      type="button"
                      onClick={() => respond(o.label, o.intent)}
                      className="rounded-lg border border-[#E8A33D]/60 px-2 py-2.5 text-sm text-[#E8A33D] transition-colors hover:bg-[#E8A33D] hover:text-[#14130F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={onSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-[#1D1B14] p-3"
          >
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your message..."
              aria-label="Type your message"
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-[#14130F] px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-[#E8A33D] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!draft.trim() || typing}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8A33D] text-[#14130F] transition-opacity disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M22 2 11 13" />
                <path d="M22 2 15 22l-4-9-9-4z" />
              </svg>
            </button>
          </form>
        </section>
      )}

      {showBanner && (
        <aside
          data-install-ui
          aria-label="Install Swagat app"
          className="fixed bottom-5 right-20 z-50 w-[min(20rem,calc(100vw-6rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#331414] text-white shadow-2xl shadow-black/50 sm:right-28"
        >
          <div className="flex items-start gap-3 p-4">
            <Image
              src="/swagat-logo.png"
              alt="Swagat at Rada"
              width={48}
              height={48}
              className="flex-shrink-0 rounded-lg bg-[#250604] p-1"
            />

            <div className="min-w-0">
              <p className="font-[family-name:--font-lora] text-base font-semibold leading-tight">
                Add Swagat to your home screen
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                Open the menu and order faster, without searching for the site.
              </p>
            </div>
          </div>

          {showInstallHelp && (
            <div
              role="note"
              className="border-t border-white/10 bg-white/[0.04] px-4 py-3"
            >
              <p className="text-xs font-medium text-[#E8A33D]">
                {installPlatform === "ios"
                  ? "Install on iPhone or iPad"
                  : "Install from your browser"}
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-white/75 marker:text-white/40">
                {installPlatform === "ios" ? (
                  <>
                    <li>Open this page in Safari.</li>
                    <li>Tap Share.</li>
                    <li>Choose “Add to Home Screen”, then tap “Add”.</li>
                  </>
                ) : installPlatform === "android" ? (
                  <>
                    <li>Open Chrome’s menu.</li>
                    <li>Choose “Install app” or “Add to Home screen”.</li>
                  </>
                ) : (
                  <>
                    <li>Click the install icon in the address bar.</li>
                    <li>
                      Or choose “Install Swagat at Rada” from the browser menu.
                    </li>
                  </>
                )}
              </ol>
            </div>
          )}

          <div className="flex items-center gap-2 border-t border-white/10 px-4 py-3">
            <button
              type="button"
              onClick={onInstallClick}
              className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-[#E8A33D] px-3 text-sm font-semibold text-[#14130F] transition-colors hover:bg-[#F2B658] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {installPlatform === "ios" ? "Show me how" : "Install app"}
            </button>
            <button
              type="button"
              onClick={dismissInstall}
              className="h-9 rounded-lg px-3 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
            >
              Not now
            </button>
          </div>
        </aside>
      )}

      {/* Launcher */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        aria-expanded={open}
        className="fixed bottom-5 right-3 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8A33D] text-[#14130F] shadow-lg shadow-black/50 transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {open ? (
            <path d="M18 6 6 18M6 6l12 12" />
          ) : (
            <path d="M21 11.5a8.4 8.4 0 0 1-12 7.6L3 21l1.9-5.6A8.4 8.4 0 1 1 21 11.5z" />
          )}
        </svg>
      </button>
    </>
  );
}