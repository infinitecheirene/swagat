"use client";

import {
  CalendarDays,
  ChevronDown,
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "../cart-provider";
import { useAuthStore } from "@/store/authStore";
import LoginPage from "@/components/auth/login";
import RegisterPage from "@/components/auth/register";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const links = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount } = useCart();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isAdmin = user?.role?.toLowerCase() === "admin";

  const accountLinks = isAdmin
    ? [
        { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
        { label: "Settings", href: "/admin/settings", icon: Settings },
      ]
    : [
        { label: "Reservations", href: "/reservation-history", icon: CalendarDays },
        { label: "My orders", href: "/order-history", icon: ShoppingBag },
        { label: "Profile", href: "/profile", icon: Settings },
      ];

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      const token = useAuthStore.getState().token;
      if (token) {
        const response = await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          console.error("Logout request failed:", response.status);
        }
      }
    } catch (error) {
      console.error("Unable to reach the logout service:", error);
    } finally {
      logout();
      setOpen(false);
      router.replace("/login");
      setLoggingOut(false);
    }
  };

  return (
    <>
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#250604]/80 backdrop-blur-sm scroll:opacity-20 transition-opacity duration-300">
      <div className="mx-auto grid h-20 max-w-[1500px] grid-cols-[auto_1fr] items-center px-5 md:grid-cols-[1fr_auto_1fr] md:px-10">
        {/* Logo */}
        <Link
          href="/"
          aria-label="Swagat at Rada home"
          className="justify-self-start"
        >
          <Image
            src="/swagat-logo.png"
            alt="Swagat at Rada logo"
            width={64}
            height={64}
            priority
          />
        </Link>

        {/* Desktop links */}
        <nav
          className="hidden items-center gap-8 lg:gap-10 md:flex"
          aria-label="Main navigation"
        >
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`group relative py-2 text-[13px] uppercase tracking-[0.2em] transition-colors ${
                  active ? "text-white" : "text-white/65 hover:text-white"
                }`}
              >
                {link.label}
                <span
                  className={`absolute inset-x-0 -bottom-0.5 h-[2px] origin-left bg-[#ff9900] transition-transform duration-300 ${
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-5 justify-self-end">
          <Link
            href="/reservations"
            className="hidden h-10 items-center bg-[#ff9900] px-5 text-[13px] font-medium uppercase tracking-[0.2em] text-[#0d0d0b] transition-colors hover:bg-white sm:inline-flex"
          >
            Reserve
          </Link>

          <Link
            href="/cart"
            aria-label={`Shopping cart with ${itemCount} items`}
            aria-current={pathname === "/cart" ? "page" : undefined}
            className="relative inline-flex h-10 w-10 items-center justify-center transition-colors hover:text-[#ff9900]"
          >
            <ShoppingBag className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ff9900] px-1 text-[10px] font-bold text-[#0d0d0b]">
                {itemCount}
              </span>
            )}
          </Link>

          {!isLoggedIn ? (
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              aria-label="Sign in or create an account"
              className="inline-flex h-10 w-10 items-center justify-center text-white transition-colors hover:text-[#ff9900] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9900]"
            >
              <CircleUserRound className="h-6 w-6" aria-hidden="true" />
            </button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open account menu"
                  className="inline-flex h-10 items-center justify-center gap-2 border border-white/25 px-3 text-sm text-white transition-colors hover:border-[#ff9900] hover:text-[#ff9900] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9900]"
                >
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden max-w-28 truncate lg:inline">
                    {user?.name?.split(" ")[0] || "Account"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="z-[60] min-w-48 border-white/15 bg-[#250604] text-white"
              >
                <DropdownMenuLabel className="max-w-56 truncate text-[#c7ad78]">
                  {user?.name || (isAdmin ? "Admin account" : "My account")}
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                {accountLinks.map(({ label, href, icon: Icon }) => (
                  <DropdownMenuItem
                    key={href}
                    asChild
                    className="cursor-pointer focus:bg-white/10 focus:text-[#ff9900]"
                  >
                    <Link href={href}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  disabled={loggingOut}
                  onSelect={(event) => {
                    event.preventDefault();
                    void handleLogout();
                  }}
                  className="cursor-pointer text-red-300 focus:bg-white/10 focus:text-red-200"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {loggingOut ? "Logging out…" : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center border border-white/20 md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile panel */}
      <nav
        className={`overflow-hidden border-t border-white/10 bg-[#250604] transition-[max-height,opacity] duration-300 ease-out md:hidden ${
          open
            ? "max-h-[520px] opacity-100"
            : "pointer-events-none max-h-0 opacity-0"
        }`}
        aria-label="Mobile navigation"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="px-5 py-4">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between border-b border-white/10 py-4 text-sm uppercase tracking-[0.2em] ${
                  active ? "text-[#ff9900]" : "text-white/80"
                }`}
              >
                {link.label}
                {active && (
                  <span className="h-2 w-2 rounded-full bg-[#ff9900]" />
                )}
              </Link>
            );
          })}

          <div className="mt-5 grid gap-3">
            <Link
              href="/reservations"
              onClick={() => setOpen(false)}
              className="flex h-12 items-center justify-center bg-[#ff9900] text-xs font-medium uppercase tracking-[0.2em] text-[#0d0d0b]"
            >
              Reserve a table
            </Link>
            {!isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setAuthMode("login");
                }}
                className="flex h-12 items-center justify-center border border-white/20 text-xs font-medium uppercase tracking-[0.2em] text-white/85 transition-colors hover:border-[#ff9900] hover:text-[#ff9900]"
              >
                Login
              </button>
            ) : (
              <>
                <p className="border-b border-white/10 pb-2 text-xs uppercase tracking-[0.2em] text-[#c7ad78]">
                  {isAdmin ? "Admin account" : "My account"}
                </p>
                {accountLinks.map(({ label, href, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex h-11 items-center gap-3 border-b border-white/10 text-sm text-white/80 transition-colors hover:text-[#ff9900]"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </Link>
                ))}
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void handleLogout()}
                  className="flex h-11 items-center gap-3 text-left text-sm text-red-300 transition-colors hover:text-red-200 disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {loggingOut ? "Logging out…" : "Logout"}
                </button>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
    <Dialog
      open={authMode !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) setAuthMode(null);
      }}
    >
      <DialogContent
        title={
          authMode === "register"
            ? "Create your Swagat account"
            : "Sign in to Swagat"
        }
        showCloseButton={false}
        className="w-[calc(100%-1rem)] max-w-3xl overflow-y-auto border-0 bg-transparent p-0 shadow-none sm:w-[calc(100%-2rem)] sm:max-w-3xl max-h-[calc(100dvh-1rem)]"
      >
        <DialogDescription className="sr-only">
          {authMode === "register"
            ? "Create a Swagat account to order and manage your reservations."
            : "Sign in to your Swagat account or create a new account."}
        </DialogDescription>
        <DialogClose asChild>
          <button
            type="button"
            aria-label="Close authentication dialog"
            className="absolute right-2 top-2 z-20 flex h-9 w-9 items-center justify-center bg-[#370A06] text-white transition-colors hover:bg-[#54170f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9900]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </DialogClose>
        {authMode === "register" ? (
          <RegisterPage
            isModal
            onSwitchToLogin={() => setAuthMode("login")}
          />
        ) : (
          <LoginPage
            isModal
            onSwitchToRegister={() => setAuthMode("register")}
            onSuccess={() => setAuthMode(null)}
          />
        )}
      </DialogContent>
    </Dialog>
    </>
  );
}
