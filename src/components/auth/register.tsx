"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Phone,
  MapPin,
  Building,
  Hash,
} from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "@/hooks/use-toast"

type RegisterPageProps = {
  isModal?: boolean
  onSwitchToLogin?: () => void
}

export default function RegisterPage({
  isModal = false,
  onSwitchToLogin,
}: RegisterPageProps = {}) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    zip_code: "",
    password: "",
    password_confirmation: "",
  })

  type FormField = keyof typeof formData
  type FormErrors = Partial<Record<FormField, string>>

  const [errors, setErrors] = useState<FormErrors>({})
  const [touched, setTouched] = useState<
    Partial<Record<FormField, boolean>>
  >({})

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const router = useRouter()
  const switchToLogin = () => {
    if (onSwitchToLogin) {
      onSwitchToLogin()
    } else {
      router.push("/login")
    }
  }

  const validateField = (
    field: FormField,
    value: string,
    currentData = formData
  ): string => {
    const trimmed = value.trim()

    switch (field) {
      case "name":
        if (!trimmed) return "Full name is required."
        if (trimmed.length < 2)
          return "Name must be at least 2 characters."
        if (trimmed.length > 100)
          return "Name cannot exceed 100 characters."
        if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u.test(trimmed))
          return "Please enter a valid full name."
        break

      case "email":
        if (!trimmed) return "Email address is required."
        if (
          trimmed.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)
        ) {
          return "Please enter a valid email address."
        }
        break

      case "phone":
        if (trimmed && !/^09\d{9}$/.test(trimmed)) {
          return "Enter a valid 11-digit mobile number starting with 09."
        }
        break

      case "city":
        if (
          trimmed &&
          !/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u.test(trimmed)
        ) {
          return "Please enter a valid city name."
        }
        if (trimmed.length > 100)
          return "City cannot exceed 100 characters."
        break

      case "address":
        if (trimmed.length > 255)
          return "Address cannot exceed 255 characters."
        break

      case "zip_code":
        if (trimmed && !/^\d{4}$/.test(trimmed))
          return "ZIP code must contain exactly 4 digits."
        break

      case "password":
        if (!value) return "Password is required."
        if (value.length < 8)
          return "Password must be at least 8 characters."
        if (value.length > 128)
          return "Password cannot exceed 128 characters."
        if (!/[A-Z]/.test(value))
          return "Include at least one uppercase letter."
        if (!/[a-z]/.test(value))
          return "Include at least one lowercase letter."
        if (!/\d/.test(value))
          return "Include at least one number."
        if (!/[^A-Za-z0-9]/.test(value))
          return "Include at least one special character."
        break

      case "password_confirmation":
        if (!value) return "Please confirm your password."
        if (value !== currentData.password)
          return "Passwords do not match."
        break
    }

    return ""
  }

  const handleInputChange = (
    field: FormField,
    value: string
  ) => {
    // Allow numbers only for phone and ZIP code.
    if (field === "phone" || field === "zip_code") {
      value = value.replace(/\D/g, "")
    }

    const updatedData = {
      ...formData,
      [field]: value,
    }

    setFormData(updatedData)

    // Validate fields that have already been touched.
    if (touched[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: validateField(field, value, updatedData),
      }))
    }

    // Revalidate password confirmation if password changes.
    if (
      field === "password" &&
      touched.password_confirmation
    ) {
      setErrors((prev) => ({
        ...prev,
        password_confirmation: validateField(
          "password_confirmation",
          updatedData.password_confirmation,
          updatedData
        ),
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
        opacity-0 shadow-lg
        transition-all duration-200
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
    `h-11 rounded-none border bg-white/70 px-4 text-[#24130f] placeholder:text-[#9b8b7c] ${errors[field] && touched[field]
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

    setTouched(
      Object.fromEntries(
        fields.map((field) => [field, true])
      )
    )

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      const firstInvalidField = fields.find(
        (field) => newErrors[field]
      )

      if (firstInvalidField) {
        document.getElementById(firstInvalidField)?.focus()
      }

      // Say what is wrong, not just that something is.
      const invalidCount = Object.keys(newErrors).length
      const extra = invalidCount - 1
      const firstMessage = firstInvalidField
        ? newErrors[firstInvalidField]
        : "Some fields contain invalid information."

      toast.error("Please check your information", {
        description:
          extra > 0
            ? `${firstMessage} ${extra} more ${extra === 1 ? "field needs" : "fields need"} fixing.`
            : firstMessage,
      })

      return
    }

    setIsSubmitting(true)

    // One toast for the whole request: it shows progress, then becomes the result.
    const toastId = toast.loading("Creating your account...")

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...formData,
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone || null,
          address: formData.address.trim() || null,
          city: formData.city.trim() || null,
          zip_code: formData.zip_code || null,
        }),
      })

      // A 500 or proxy page may not be JSON; don't report that as a network failure.
      const data = await response.json().catch(() => ({}))

      if (response.ok && data.success) {
        toast.success("Registration Successful!", {
          id: toastId,
          description:
            "Please check your email to verify your account.",
          duration: 5000,
        })

        setTimeout(() => {
          switchToLogin()
        }, 2000)
      } else {
        if (data.registrationCreated) {
          toast.warning("Account Created, Email Not Sent", {
            id: toastId,
            description: data.message,
            duration: 8000,
            action: {
              label: "Go to sign in",
              onClick: switchToLogin,
            },
          })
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

          const firstBackendMessage = fields
            .map((field) => backendErrors[field])
            .find(Boolean)

          toast.error("Registration Validation Failed", {
            id: toastId,
            description:
              firstBackendMessage ||
              "Please review the highlighted fields.",
          })
        } else {
          toast.error("Registration Failed", {
            id: toastId,
            description:
              data.message ||
              "Registration failed. Please try again.",
          })
        }
      }
    } catch (error) {
      console.error("Registration error:", error)

      toast.error("Connection Error", {
        id: toastId,
        description:
          "Unable to register. Please check your connection and try again.",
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
            : "min-h-[calc(100svh-8rem)] bg-[#120302] p-4"
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(199,173,120,0.12),transparent_45%)]"
        />

        <div
          className={`relative grid w-full overflow-hidden border border-[#c7ad78]/25 bg-[#f1e9db] shadow-[0_30px_100px_rgba(0,0,0,0.4)] ${
            isModal
              ? "max-w-3xl grid-cols-1"
              : "max-w-6xl lg:grid-cols-[0.78fr_1.22fr]"
          }`}
        >

          {/* LEFT BRANDING SECTION */}
          <aside
            className={`relative hidden flex-col justify-between overflow-hidden bg-[#370A06] p-10 text-[#efeee6] ${
              isModal ? "" : "min-h-[600px] lg:flex"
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
              Swagat<span className="text-[#ff9900]"></span>
            </Link>

            <div className="relative max-w-sm">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-[#ffb84d]">
                Made to be shared
              </p>

              <h1 className="font-display text-4xl font-medium leading-tight xl:text-5xl">
                Find your place at our table.
              </h1>

              <p className="mt-8 border-t border-white/20 pt-5 text-xs uppercase leading-6 tracking-[0.16em] text-white/65">
                Flavours rooted in tradition
                <br />
                105 Rada Street, Makati
              </p>
            </div>
          </aside>

          {/* REGISTRATION FORM */}
          <section className={`flex items-center ${isModal ? "p-5 pt-12 sm:p-8" : "p-6"}`}>
            <div className="mx-auto w-full max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9b552d]">
                Join us
              </p>

              <h2 className="mt-2 font-display text-4xl font-medium text-[#24130f] sm:text-5xl">
                Create account
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#66564c]">
                A few details, then make yourself at home.
              </p>

              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-7 space-y-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  {/* FULL NAME */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="name" className="text-sm font-semibold text-[#38251e]">
                      <User className="h-4 w-4 text-[#9b552d]" />
                      Full name *
                    </Label>

                    <Input
                      id="name"
                      autoComplete="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      onBlur={() => handleBlur("name")}
                      placeholder="Your full name"
                      required
                      maxLength={100}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? "name-error" : undefined}
                      className={inputClass("name")}
                      disabled={isSubmitting}
                    />

                    {renderError("name")}
                  </div>

                  {/* EMAIL */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="email" className="text-sm font-semibold text-[#38251e]">
                      <Mail className="h-4 w-4 text-[#9b552d]" />
                      Email address *
                    </Label>

                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      onBlur={() => handleBlur("email")}
                      placeholder="you@example.com"
                      required
                      maxLength={254}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? "email-error" : undefined}
                      className={inputClass("email")}
                      disabled={isSubmitting}
                    />

                    {renderError("email")}
                  </div>

                  {/* PHONE */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="phone" className="text-sm font-semibold text-[#38251e]">
                      <Phone className="h-4 w-4 text-[#9b552d]" />
                      Phone number
                    </Label>

                    <Input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      onBlur={() => handleBlur("phone")}
                      placeholder="09XXXXXXXXX"
                      maxLength={11}
                      aria-invalid={!!errors.phone}
                      aria-describedby={errors.phone ? "phone-error" : undefined}
                      className={inputClass("phone")}
                      disabled={isSubmitting}
                    />

                    {renderError("phone")}
                  </div>

                  {/* CITY */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="city" className="text-sm font-semibold text-[#38251e]">
                      <Building className="h-4 w-4 text-[#9b552d]" />
                      City
                    </Label>

                    <Input
                      id="city"
                      autoComplete="address-level2"
                      value={formData.city}
                      onChange={(e) => handleInputChange("city", e.target.value)}
                      onBlur={() => handleBlur("city")}
                      placeholder="Your city"
                      maxLength={100}
                      aria-invalid={!!errors.city}
                      aria-describedby={errors.city ? "city-error" : undefined}
                      className={inputClass("city")}
                      disabled={isSubmitting}
                    />

                    {renderError("city")}
                  </div>

                  {/* ADDRESS */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="address" className="text-sm font-semibold text-[#38251e]">
                      <MapPin className="h-4 w-4 text-[#9b552d]" />
                      Address
                    </Label>

                    <Input
                      id="address"
                      autoComplete="street-address"
                      value={formData.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      onBlur={() => handleBlur("address")}
                      placeholder="Street address"
                      maxLength={255}
                      aria-invalid={!!errors.address}
                      aria-describedby={errors.address ? "address-error" : undefined}
                      className={inputClass("address")}
                      disabled={isSubmitting}
                    />

                    {renderError("address")}
                  </div>

                  {/* ZIP CODE */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="zip_code" className="text-sm font-semibold text-[#38251e]">
                      <Hash className="h-4 w-4 text-[#9b552d]" />
                      ZIP code
                    </Label>

                    <Input
                      id="zip_code"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      value={formData.zip_code}
                      onChange={(e) => handleInputChange("zip_code", e.target.value)}
                      onBlur={() => handleBlur("zip_code")}
                      placeholder="Postal code"
                      maxLength={4}
                      aria-invalid={!!errors.zip_code}
                      aria-describedby={errors.zip_code ? "zip_code-error" : undefined}
                      className={inputClass("zip_code")}
                      disabled={isSubmitting}
                    />

                    {renderError("zip_code")}
                  </div>

                  {/* PASSWORD */}
                  <div className="group relative space-y-2">
                    <Label htmlFor="password" className="text-sm font-semibold text-[#38251e]">
                      <Lock className="h-4 w-4 text-[#9b552d]" />
                      Password *
                    </Label>

                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={formData.password}
                        onChange={(e) => handleInputChange("password", e.target.value)}
                        onBlur={() => handleBlur("password")}
                        placeholder="At least 8 characters"
                        required
                        minLength={8}
                        maxLength={128}
                        aria-invalid={!!errors.password}
                        aria-describedby={errors.password ? "password-error" : undefined}
                        className={`${inputClass("password")} pr-12`}
                        disabled={isSubmitting}
                      />

                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword(!showPassword)}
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

                    <p className="text-[11px] leading-5 text-[#806c5e]">
                      Use at least 8 characters with uppercase, lowercase, a number and a special character.
                    </p>
                  </div>

                  {/* CONFIRM PASSWORD */}
                  <div className="group relative space-y-2">
                    <Label
                      htmlFor="password_confirmation"
                      className="text-sm font-semibold text-[#38251e]"
                    >
                      <Lock className="h-4 w-4 text-[#9b552d]" />
                      Confirm password *
                    </Label>

                    <div className="relative">
                      <Input
                        id="password_confirmation"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={formData.password_confirmation}
                        onChange={(e) => handleInputChange("password_confirmation", e.target.value)}
                        onBlur={() => handleBlur("password_confirmation")}
                        placeholder="Enter password again"
                        required
                        maxLength={128}
                        aria-invalid={!!errors.password_confirmation}
                        aria-describedby={
                          errors.password_confirmation
                            ? "password_confirmation-error"
                            : undefined
                        }
                        className={`${inputClass("password_confirmation")} pr-12`}
                        disabled={isSubmitting}
                      />

                      <button
                        type="button"
                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#80513a] transition-colors hover:text-[#370A06]"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {renderError("password_confirmation")}
                  </div>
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
                      Creating account...
                    </span>
                  ) : (
                    <>
                      Create your account
                    </>
                  )}
                </Button>

                <p className="border-t border-[#d6c9b7] pt-4 text-center text-sm text-[#66564c]">
                  Already part of Swagat?{" "}
                  {onSwitchToLogin ? (
                    <button
                      type="button"
                      onClick={switchToLogin}
                      className="font-semibold text-[#8f3d20] underline decoration-[#c7ad78] underline-offset-4 transition-colors hover:text-[#370A06]"
                    >
                      Sign in
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      className="font-semibold text-[#8f3d20] underline decoration-[#c7ad78] underline-offset-4 transition-colors hover:text-[#370A06]"
                    >
                      Sign in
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