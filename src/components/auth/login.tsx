
"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, Lock, Eye, EyeOff } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "@/hooks/use-toast"
import { useAuthStore } from "@/store/authStore"

type LoginPageProps = {
  isModal?: boolean
  onSwitchToRegister?: () => void
  onSuccess?: () => void
}

export default function LoginPage({
  isModal = false,
  onSwitchToRegister,
  onSuccess,
}: LoginPageProps = {}) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  })

  type FormField = keyof typeof formData
  type FormErrors = Partial<Record<FormField, string>>

  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<
    Partial<Record<FormField, boolean>>
  >({})

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const router = useRouter()
  const login = useAuthStore((state) => state.login)

  const validateField = (
    field: FormField,
    value: string
  ): string => {
    const trimmed = value.trim()

    switch (field) {
      case "email":
        if (!trimmed) {
          return "Email address is required."
        }

        if (
          trimmed.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
        ) {
          return "Please enter a valid email address."
        }

        break

      case "password":
        if (!value) {
          return "Password is required."
        }

        if (value.length < 8) {
          return "Password must be at least 8 characters."
        }

        if (value.length > 128) {
          return "Password cannot exceed 128 characters."
        }

        break
    }

    return ""
  }

  const handleInputChange = (
    field: FormField,
    value: string
  ) => {
    const updatedData = {
      ...formData,
      [field]: value,
    }

    setFormData(updatedData)

    if (touched[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: validateField(field, value),
      }))
    }
  }

  const handleBlur = (field: FormField) => {
    setTouched((prev) => ({
      ...prev,
      [field]: true,
    }))

    setErrors((prev) => ({
      ...prev,
      [field]: validateField(field, formData[field]),
    }))
  }

  const renderError = (field: FormField) => {
    if (!touched[field] || !errors[field]) return null

    return (
      <div
        id={`${field}-error`}
        role="alert"
        className="
          invisible absolute left-0 top-full z-50 mt-2
          max-w-[280px] rounded-md bg-[#370A06]
          px-3 py-2 text-xs font-medium text-white
          opacity-0 shadow-lg transition-all duration-200
          group-hover:visible group-hover:opacity-100
          group-focus-within:visible group-focus-within:opacity-100
          pointer-events-none
          before:absolute before:-top-1 before:left-4
          before:h-2 before:w-2 before:rotate-45
          before:bg-[#370A06]
        "
      >
        <span className="relative z-10 flex items-center gap-2">
          <span className="font-bold text-red-300">!</span>
          {errors[field]}
        </span>
      </div>
    )
  }

  const inputClass = (field: FormField) =>
    `h-12 rounded-none border bg-white/70 px-4 text-[#24130f] placeholder:text-[#9b8b7c] ${
      errors[field] && touched[field]
        ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/25"
        : "border-[#c9b9a2] focus-visible:border-[#9b552d] focus-visible:ring-[#9b552d]/25"
    }`

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (isSubmitting) return

    const fields = Object.keys(formData) as FormField[]
    const newErrors: FormErrors = {}

    fields.forEach((field) => {
      const error = validateField(field, formData[field])

      if (error) {
        newErrors[field] = error
      }
    })

    setTouched({
      email: true,
      password: true,
    })

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      const firstInvalidField = fields.find(
        (field) => newErrors[field]
      )

      if (firstInvalidField) {
        document.getElementById(firstInvalidField)?.focus()
      }

      toast.error("Please check your information", {
        description:
          "Some fields contain invalid information. Please correct them before continuing.",
      })

      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        const token =
          data.token ||
          data.data?.token ||
          data.access_token

        const user =
          data.user ||
          data.data?.user ||
          data.data

        if (token && user) {
          login({ ...user, token })
          onSuccess?.()

          toast.success("Login Successful!", {
            description: "Welcome back to Swagat!",
          })

          const userRole =
            user?.role?.toLowerCase?.() || user?.role || ""

          const isAdmin = userRole === "admin"
          const isCustomer =
            userRole === "customer" || userRole === "user"

          let redirectPath = "/"

          if (isAdmin) {
            redirectPath = "/admin/dashboard"
          } else if (isCustomer) {
            redirectPath = "/"
          }

          setTimeout(() => {
            router.push(redirectPath)
          }, 1500)
        } else {
          toast.error("Login Failed", {
            description:
              "The server response was incomplete. Please try again.",
          })
        }
      } else if (response.status === 422 && data.errors) {
        const backendErrors: FormErrors = {}

        Object.entries(data.errors).forEach(
          ([field, messages]) => {
            if (field in formData) {
              backendErrors[field as FormField] =
                Array.isArray(messages)
                  ? String(messages[0])
                  : String(messages)
            }
          }
        )

        setErrors((prev) => ({
          ...prev,
          ...backendErrors,
        }))

        setTouched((prev) => ({
          ...prev,
          ...Object.fromEntries(
            Object.keys(backendErrors).map((field) => [
              field,
              true,
            ])
          ),
        }))

        toast.error("Validation Failed", {
          description: "Please review the highlighted fields.",
        })
      } else {
        toast.error("Login Failed", {
          description:
            data.message ||
            "Invalid email or password. Please try again.",
        })
      }
    } catch (error) {
      console.error("Login error:", error)

      toast.error("Connection Error", {
        description:
          "Unable to login. Please check your connection and try again.",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <main
        className={`relative isolate flex items-center justify-center overflow-hidden ${
          isModal
            ? "bg-transparent p-0"
            : "min-h-[calc(100svh-8rem)] bg-[#120302] px-4 py-10 sm:px-6 lg:py-16"
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,173,120,0.12),transparent_45%)]"
        />

        <div
          className={`relative grid w-full overflow-hidden border border-[#c7ad78]/25 bg-[#f1e9db] shadow-[0_30px_100px_rgba(0,0,0,0.4)] ${
            isModal
              ? "max-w-2xl grid-cols-1"
              : "max-w-5xl lg:grid-cols-[0.9fr_1.1fr]"
          }`}
        >

          {/* LEFT BRANDING SECTION */}
          <aside
            className={`relative hidden flex-col justify-between overflow-hidden bg-[#370A06] p-10 text-[#efeee6] xl:p-14 ${
              isModal ? "" : "min-h-[590px] lg:flex"
            }`}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/hero-banner.png')",
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#120302]/90 via-[#120302]/65 to-[#120302]/50" />

            <Link
              href="/"
              className="relative font-display text-3xl tracking-wide text-[#efeee6]"
            >
              Swagat
            </Link>

            <div className="relative max-w-sm">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#ffb84d]">
                A table set for you
              </p>

              <h1 className="font-display text-4xl font-medium leading-tight xl:text-5xl">
                Flavours rooted in tradition.
              </h1>

              <p className="mt-8 border-t border-white/20 pt-5 text-xs uppercase leading-6 tracking-[0.16em] text-white/65">
                105 Rada Street
                <br />
                Legazpi Village, Makati
              </p>
            </div>
          </aside>

          {/* LOGIN FORM */}
          <section
            className={`flex items-center px-6 ${
              isModal ? "py-8 sm:px-10" : "py-10 sm:px-10 sm:py-14 lg:px-14"
            }`}
          >
            <div className="mx-auto w-full max-w-md">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9b552d]">
                Welcome back
              </p>

              <h2 className="mt-3 font-display text-4xl font-medium text-[#24130f] sm:text-5xl">
                Sign in
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#66564c]">
                Pick up where you left off. Your table is waiting.
              </p>

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-9 space-y-6"
              >

                {/* EMAIL */}
                <div className="group relative space-y-2">
                  <Label
                    htmlFor="email"
                    className="text-sm font-semibold text-[#38251e]"
                  >
                    <Mail className="h-4 w-4 text-[#9b552d]" />
                    Email address *
                  </Label>

                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) =>
                      handleInputChange("email", e.target.value)
                    }
                    onBlur={() => handleBlur("email")}
                    placeholder="you@example.com"
                    required
                    maxLength={254}
                    aria-invalid={!!errors.email}
                    aria-describedby={
                      errors.email ? "email-error" : undefined
                    }
                    className={inputClass("email")}
                    disabled={isSubmitting}
                  />

                  {renderError("email")}
                </div>

                {/* PASSWORD */}
                <div className="group relative space-y-2">
                  <Label
                    htmlFor="password"
                    className="text-sm font-semibold text-[#38251e]"
                  >
                    <Lock className="h-4 w-4 text-[#9b552d]" />
                    Password *
                  </Label>

                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={formData.password}
                      onChange={(e) =>
                        handleInputChange("password", e.target.value)
                      }
                      onBlur={() => handleBlur("password")}
                      placeholder="Enter your password"
                      required
                      minLength={8}
                      maxLength={128}
                      aria-invalid={!!errors.password}
                      aria-describedby={
                        errors.password ? "password-error" : undefined
                      }
                      className={`${inputClass("password")} pr-12`}
                      disabled={isSubmitting}
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#80513a] transition-colors hover:text-[#370A06]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {renderError("password")}
                </div>

                {/* SUBMIT BUTTON */}
                <Button
                  type="submit"
                  className="h-13 w-full rounded-none bg-[#370A06] text-xs font-bold uppercase tracking-[0.2em] text-[#f4ead8] shadow-none transition-colors hover:bg-[#54170f] disabled:opacity-60"
                  size="lg"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing in...
                    </span>
                  ) : (
                    <>
                      Sign in to Swagat
                    </>
                  )}
                </Button>

                <p className="border-t border-[#d6c9b7] pt-5 text-center text-sm text-[#66564c]">
                  New to Swagat?{" "}
                  {onSwitchToRegister ? (
                    <button
                      type="button"
                      onClick={onSwitchToRegister}
                      className="font-semibold text-[#8f3d20] underline decoration-[#c7ad78] underline-offset-4 transition-colors hover:text-[#370A06]"
                    >
                      Create an account
                    </button>
                  ) : (
                    <Link
                      href="/register"
                      className="font-semibold text-[#8f3d20] underline decoration-[#c7ad78] underline-offset-4 transition-colors hover:text-[#370A06]"
                    >
                      Create an account
                    </Link>
                  )}
                </p>
              </form>
            </div>
          </section>
        </div>
      </main>

    </>
  )
}
