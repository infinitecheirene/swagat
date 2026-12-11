"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Edit, Mail, MapPin, Phone, Plus, Trash2 } from "lucide-react"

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

function AddressCard({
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
  const locality = [address.city, address.state].filter(Boolean).join(", ")
  const postalCountry = [address.postal_code, address.country].filter(Boolean).join(", ")

  return (
    <li
      className={cn(
        "flex flex-col rounded-xl border bg-[#1D1B14] p-5",
        address.is_default ? "border-[#E8A33D]/60" : "border-white/10",
      )}
    >
      {address.is_default && (
        <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E8A33D] px-2.5 py-1 text-xs font-semibold text-[#14130F]">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Default address
        </span>
      )}

      <address className="not-italic">
        <p className="break-words font-display text-lg font-medium leading-snug text-[#f1e9db]">{address.street}</p>
        {locality && <p className="mt-1 text-sm text-white/65">{locality}</p>}
        {postalCountry && <p className="text-sm text-white/50">{postalCountry}</p>}
      </address>

      <div className="mt-5 flex flex-wrap items-center gap-1 border-t border-white/10 pt-3">
        {!address.is_default && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSetDefault(address.id)}
            disabled={busy}
            className="text-[#E8A33D] hover:bg-[#E8A33D]/10 hover:text-[#F2B658]"
          >
            Make default
          </Button>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Button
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
      </div>
    </li>
  )
}

function AddressSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading addresses">
      {[0, 1].map((i) => (
        <li key={i} className="space-y-3 rounded-xl border border-white/10 bg-[#1D1B14] p-5">
          <div className="h-6 w-3/4 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-4 w-2/5 animate-pulse rounded bg-white/[0.06]" />
        </li>
      ))}
    </ul>
  )
}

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

        {/* Profile */}
        <section aria-labelledby="profile-heading" className="mt-8 rounded-xl border border-white/10 bg-[#1D1B14] p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#E8A33D] font-display text-2xl font-medium text-[#14130F]"
            >
              {user.name?.trim().charAt(0).toUpperCase() || "S"}
            </div>
            <div className="min-w-0">
              <h2 id="profile-heading" className="truncate font-display text-2xl font-medium text-[#f1e9db]">
                {user.name}
              </h2>
              <p className="text-sm text-white/55">Customer profile</p>
            </div>
          </div>

          <dl className="mt-6 grid gap-5 border-t border-white/10 pt-5 sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="flex items-center gap-2 text-sm text-white/55">
                <Mail className="h-4 w-4 text-[#E8A33D]" aria-hidden="true" />
                Email
              </dt>
              <dd className="mt-1 break-all text-base text-white">{user.email}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-sm text-white/55">
                <Phone className="h-4 w-4 text-[#E8A33D]" aria-hidden="true" />
                Phone
              </dt>
              <dd className="mt-1 text-base text-white">{user.phone || "Not provided"}</dd>
            </div>
          </dl>
        </section>

        {/* Addresses */}
        <section aria-labelledby="addresses-heading" className="mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="addresses-heading" className="font-display text-2xl font-medium text-[#f1e9db]">
                Delivery addresses
              </h2>
              <p className="mt-1 text-sm text-white/60">
                {atLimit
                  ? `You’ve saved the maximum of ${MAX_ADDRESSES} addresses. Delete one to add another.`
                  : `${addresses.length} of ${MAX_ADDRESSES} saved. Your default address is used at checkout.`}
              </p>
            </div>
            <Button onClick={openAdd} disabled={atLimit || loading} className={cn("h-11 self-start px-5 sm:self-auto", primaryBtn)}>
              <Plus className="mr-2 h-4 w-4" />
              Add address
            </Button>
          </div>

          <div className="mt-6">
            {loading ? (
              <AddressSkeleton />
            ) : loadError ? (
              <div className="rounded-xl border border-dashed border-white/15 px-6 py-12 text-center">
                <p className="font-display text-xl font-medium text-[#f1e9db]">We couldn’t load your addresses</p>
                <p className="mt-1 text-sm text-white/60">Check your connection and try again.</p>
                <Button onClick={() => void fetchAddresses(user.token)} className={cn("mt-5", primaryBtn)}>
                  Try again
                </Button>
              </div>
            ) : sorted.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 px-6 py-12 text-center">
                <MapPin className="mx-auto mb-3 h-8 w-8 text-[#E8A33D]/70" aria-hidden="true" />
                <p className="font-display text-xl font-medium text-[#f1e9db]">No addresses yet</p>
                <p className="mt-1 text-sm text-white/60">Add a delivery address to check out faster.</p>
                <Button onClick={openAdd} className={cn("mt-5", primaryBtn)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add your first address
                </Button>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {sorted.map((address) => (
                  <AddressCard
                    key={address.id}
                    address={address}
                    busy={busyId === address.id}
                    onSetDefault={handleSetDefault}
                    onEdit={openEdit}
                    onDelete={setAddressToDelete}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>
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