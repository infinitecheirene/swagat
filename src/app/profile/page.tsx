"use client"

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Edit, MapPin, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { AddAddressModal, type AddressFormData } from "@/components/add-address-modal"
import { toast } from "@/hooks/use-toast"
import { fetchApi } from "@/lib/api"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import TestimonialCta from "@/components/sections/testimonial-cta"

interface Address {
  id: number
  street: string
  city: string | null
  state: string | null
  postal_code: string | null
  country: string | null
  is_default: boolean
}

interface User {
  id: string | number
  name: string
  email: string
  phone?: string
  address?: string
  city?: string
  zip_code?: string
  token: string
}

const MAX_ADDRESSES = 5

const primaryBtn = "bg-[#E8A33D] font-semibold text-[#14130F] hover:bg-[#F2B658]"
const quietBtn = "text-white/70 hover:bg-white/10 hover:text-white"
const fieldCls =
  "h-11 w-full cursor-default rounded-lg border border-white/15 bg-black/25 px-3.5 text-base text-white/90 outline-none read-only:text-white/80 focus-visible:border-[#E8A33D] focus-visible:ring-2 focus-visible:ring-[#E8A33D]/30"

/* ============================== form building blocks ============================== */

// One labelled row of the settings form: description on the left, controls on the right
function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-6 border-t border-white/10 py-8 first:border-t-0 first:pt-0 lg:grid-cols-[14rem_1fr] lg:gap-10"
    >
      <div>
        <h2 id={id} className="font-display text-xl font-medium text-[#f1e9db]">
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-white/55">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

function Field({
  id,
  label,
  value,
  type = "text",
  placeholder,
  className,
}: {
  id: string
  label: string
  value: string
  type?: string
  placeholder?: string
  className?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white/80">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        readOnly
        className={fieldCls}
      />
    </div>
  )
}

function AddressOption({
  address,
  busy,
  onSetDefault,
  onEdit,
  onDelete,
}: {
  address: Address
  busy: boolean
  onSetDefault: (id: number) => void
  onEdit: (a: Address) => void
  onDelete: (id: number) => void
}) {
  const inputId = `address-${address.id}`
  const detail = [address.city, address.state, address.postal_code, address.country].filter(Boolean).join(", ")

  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border p-4 transition-colors",
        address.is_default ? "border-[#E8A33D]/70 bg-[#E8A33D]/[0.06]" : "border-white/12 bg-black/20",
      )}
    >
      <input
        id={inputId}
        type="radio"
        name="default-address"
        checked={address.is_default}
        disabled={busy}
        onChange={() => onSetDefault(address.id)}
        className="h-4 w-4 shrink-0 cursor-pointer accent-[#E8A33D] disabled:cursor-not-allowed"
      />
      <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer">
        <span className="block break-words text-base font-medium text-white">{address.street}</span>
        {detail && <span className="mt-0.5 block text-sm text-white/55">{detail}</span>}
        {address.is_default && <span className="mt-1 block text-xs font-medium text-[#E8A33D]">Default address</span>}
      </label>
      <div className="ml-auto flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onEdit(address)}
          disabled={busy}
          aria-label={`Edit ${address.street}`}
          className={quietBtn}
        >
          <Edit className="mr-1.5 h-4 w-4" />
          Edit
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onDelete(address.id)}
          disabled={busy}
          aria-label={`Delete ${address.street}`}
          className="text-red-300 hover:bg-red-500/10 hover:text-red-200"
        >
          <Trash2 className="mr-1.5 h-4 w-4" />
          Delete
        </Button>
      </div>
    </li>
  )
}

function AddressSkeleton() {
  return (
    <ul className="space-y-3" aria-busy="true" aria-label="Loading addresses">
      {[0, 1].map((i) => (
        <li key={i} className="flex items-center gap-4 rounded-lg border border-white/10 bg-black/20 p-4">
          <div className="h-4 w-4 animate-pulse rounded-full bg-white/[0.08]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.06]" />
          </div>
        </li>
      ))}
    </ul>
  )
}

/* ============================== page ============================== */

export default function ProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingData, setEditingData] = useState<AddressFormData | undefined>()
  const [busyId, setBusyId] = useState<number | null>(null)
  const [addressToDelete, setAddressToDelete] = useState<number | null>(null)

  const fetchAddresses = useCallback(async (token: string) => {
    setLoading(true)
    setLoadError(false)
    try {
      const data = await fetchApi<{ addresses?: Address[] }>("/api/addresses", {
        headers: { Authorization: `Bearer ${token}` },
      })
      setAddresses(Array.isArray(data?.addresses) ? data.addresses : [])
    } catch (error) {
      console.error("Error fetching addresses:", error instanceof Error ? error.name : "Unknown error")
      setLoadError(true)
      toast({
        title: "Couldn’t load addresses",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user_data")
      const storedToken = localStorage.getItem("auth_token")

      if (!storedUser || !storedToken) {
        router.push("/login")
        return
      }

      setUser({ ...JSON.parse(storedUser), token: storedToken })
      void fetchAddresses(storedToken)
    } catch (error) {
      console.error("Error loading user:", error)
      router.push("/login")
    }
  }, [router, fetchAddresses])

  // Default address first, then oldest first
  const sorted = useMemo(
    () => [...addresses].sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.id - b.id),
    [addresses],
  )

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingId(null)
    setEditingData(undefined)
  }

  const openAdd = () => {
    setEditingId(null)
    setEditingData(undefined)
    setIsModalOpen(true)
  }

  const openEdit = (address: Address) => {
    setEditingId(address.id)
    setEditingData({
      street: address.street,
      city: address.city ?? "",
      state: address.state ?? "",
      postal_code: address.postal_code ?? "",
      country: address.country ?? "",
    })
    setIsModalOpen(true)
  }

  const handleSaveAddress = async (formData: AddressFormData) => {
    if (!user?.token) return
    const editing = editingId

    try {
      const data = await fetchApi<{ data?: Address; address?: Address }>(
        editing ? `/api/addresses/${editing}` : "/api/addresses",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.token}` },
          body: JSON.stringify(formData),
        },
      )
      const saved = data?.data ?? data?.address
      if (!saved) throw new Error("The address could not be saved.")

      setAddresses((list) => (editing ? list.map((a) => (a.id === editing ? saved : a)) : [...list, saved]))
      handleCloseModal()
      toast({ title: editing ? "Address updated" : "Address added" })
    } catch (error) {
      console.error("Error saving address:", error instanceof Error ? error.name : "Unknown error")
      toast({
        title: "Couldn’t save address",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    }
  }

  const handleDeleteAddress = async () => {
    if (!user?.token || addressToDelete === null) return
    const id = addressToDelete
    setAddressToDelete(null)
    setBusyId(id)

    try {
      await fetchApi<unknown>(`/api/addresses/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` },
      })

      setAddresses((list) => list.filter((a) => a.id !== id))
      toast({ title: "Address deleted" })
    } catch (error) {
      console.error("Error deleting address:", error instanceof Error ? error.name : "Unknown error")
      toast({
        title: "Couldn’t delete address",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleSetDefault = async (id: number) => {
    if (!user?.token) return
    setBusyId(id)

    try {
      await fetchApi<unknown>(`/api/addresses/${id}/set-default`, {
        method: "POST",
        headers: { Authorization: `Bearer ${user.token}` },
      })

      setAddresses((list) => list.map((a) => ({ ...a, is_default: a.id === id })))
      toast({ title: "Default address updated" })
    } catch (error) {
      console.error("Error setting default address:", error instanceof Error ? error.name : "Unknown error")
      toast({
        title: "Couldn’t update default address",
        description: getUserFriendlyErrorMessage(error, "Please try again."),
        variant: "destructive",
      })
    } finally {
      setBusyId(null)
    }
  }

  if (!user) return null

  const atLimit = addresses.length >= MAX_ADDRESSES

  return (
    <main className="min-h-screen bg-[#170503] px-4 pb-16 pt-28 text-white sm:pt-32">
      <div className="mx-auto w-full max-w-4xl">
        <header className="border-b border-[#c7ad78]/20 pb-7">
          <h1 className="font-display text-4xl font-medium text-[#f1e9db]">Account settings</h1>
          <p className="mt-2 text-sm text-white/60">Your contact details and the addresses we deliver to.</p>
        </header>

        <div className="mt-8 rounded-xl border border-white/10 bg-[#250604]/90 p-5 sm:p-8">
          {/* Contact details */}
          <FormSection
            id="contact-heading"
            title="Contact details"
            description="We use these to confirm orders and reach you about deliveries."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="profile-name" label="Full name" value={user.name ?? ""} className="sm:col-span-2" />
              <Field id="profile-email" label="Email address" type="email" value={user.email ?? ""} />
              <Field id="profile-phone" label="Phone number" type="tel" value={user.phone ?? ""} placeholder="Not provided" />
            </div>
          </FormSection>

          {/* Addresses */}
          <FormSection
            id="addresses-heading"
            title="Delivery addresses"
            description={
              atLimit
                ? `You’ve saved the maximum of ${MAX_ADDRESSES} addresses. Delete one to add another.`
                : `${addresses.length} of ${MAX_ADDRESSES} saved. The selected address is used at checkout.`
            }
          >
            {loading ? (
              <AddressSkeleton />
            ) : loadError ? (
              <div className="rounded-lg border border-dashed border-white/15 px-6 py-10 text-center">
                <p className="font-display text-lg font-medium text-[#f1e9db]">We couldn’t load your addresses</p>
                <p className="mt-1 text-sm text-white/60">Check your connection and try again.</p>
                <Button type="button" onClick={() => void fetchAddresses(user.token)} className={cn("mt-5", primaryBtn)}>
                  Try again
                </Button>
              </div>
            ) : (
              <>
                {sorted.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-white/15 px-6 py-10 text-center">
                    <MapPin className="mx-auto mb-3 h-7 w-7 text-[#E8A33D]/70" aria-hidden="true" />
                    <p className="font-display text-lg font-medium text-[#f1e9db]">No addresses yet</p>
                    <p className="mt-1 text-sm text-white/60">Add a delivery address to check out faster.</p>
                  </div>
                ) : (
                  <fieldset>
                    <legend className="mb-3 text-sm font-medium text-white/80">Default address</legend>
                    <ul className="space-y-3">
                      {sorted.map((address) => (
                        <AddressOption
                          key={address.id}
                          address={address}
                          busy={busyId === address.id}
                          onSetDefault={handleSetDefault}
                          onEdit={openEdit}
                          onDelete={setAddressToDelete}
                        />
                      ))}
                    </ul>
                  </fieldset>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={openAdd}
                  disabled={atLimit}
                  className="mt-4 h-11 w-full border-dashed border-white/25 bg-transparent text-white/80 hover:border-[#E8A33D]/60 hover:bg-white/5 hover:text-[#E8A33D]"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {sorted.length === 0 ? "Add your first address" : "Add address"}
                </Button>
              </>
            )}
          </FormSection>
        </div>
        <TestimonialCta />
      </div>

      {/* Add/Edit Address Modal */}
      <AddAddressModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSaveAddress}
        isEditing={editingId !== null}
        initialData={editingData}
      />

      {/* Delete confirmation */}
      <AlertDialog open={addressToDelete !== null} onOpenChange={(open) => !open && setAddressToDelete(null)}>
        <AlertDialogContent className="max-w-md border-white/10 bg-[#1D1B14] text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl font-medium text-[#f1e9db]">
              Delete this address?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-6 text-white/65">
              This removes the address from your account. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="mt-0 border-white/20 bg-transparent text-white/75 hover:bg-white/5 hover:text-white">
              Keep address
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAddress} className="bg-red-600 text-white hover:bg-red-700">
              Delete address
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}