"use client"

import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import Image from "next/image"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit,
  Eye,
  Flame,
  Leaf,
  Loader2,
  MoreHorizontal,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { useToast } from "@/hooks/use-toast"
import { getUserFriendlyErrorMessage } from "@/lib/errors"
import { ErrorState } from "@/components/ui/error-state"
import { canonicalDishUrl, slugifyDishName, type SpiceLevel } from "@/lib/menu-data"
import { cn } from "@/lib/utils"

interface Product {
  id: number
  name: string
  description: string
  price: number | string
  image: string | null
  category: string
  is_spicy?: boolean
  full_description?: string
  vegan_option?: boolean
  spice_level?: SpiceLevel
  allergens?: string
  discounted_price?: number | string | null
  is_swagat_favorite?: boolean
  slug?: string
  meta_title?: string
  meta_description?: string
  canonical_url?: string
  og_image?: string
  created_at: string
  updated_at: string
}

const categories = [
  "Appetizers",
  "Seafood Specialties",
  "Paneer Specialties",
  "Indian Soup",
  "Vegetarian Specialties",
  "Grilled in the Claypot",
  "Biryani Specialties",
  "Raita (goes with biryani)",
  "Rice and Bread",
  "Chicken Specialties",
  "Mutton Specialties",
  "Dessert",
]

type SortKey = "name" | "category" | "price" | "created_at"
type SortDir = "asc" | "desc"
type PropertyFilter = "all" | "favorite" | "spicy" | "vegan"

const sortOptions = [
  { value: "created_at:desc", label: "Newest first" },
  { value: "created_at:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "price:asc", label: "Price low to high" },
  { value: "price:desc", label: "Price high to low" },
  { value: "category:asc", label: "Category A–Z" },
]

const propertyOptions = [
  { value: "all", label: "All dishes" },
  { value: "favorite", label: "Swagat Favorite" },
  { value: "spicy", label: "Spicy" },
  { value: "vegetarian", label: "Vegetarian" },
]

const spiceOptions = [
  { value: "Mild", label: "Mild" },
  { value: "Medium", label: "Medium" },
  { value: "Spicy", label: "Spicy" },
  { value: "Customizable", label: "Customizable" },
]

const pageSizeOptions = [
  { value: "10", label: "10" },
  { value: "25", label: "25" },
  { value: "50", label: "50" },
  { value: "all", label: "All" },
]

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  is_spicy: false,
  is_swagat_favorite: false,
  vegan_option: false,
  spice_level: "Mild" as SpiceLevel,
  full_description: "",
  allergens: "",
  discounted_price: "",
  slug: "",
  meta_title: "",
  meta_description: "",
  canonical_url: "",
  og_image: "",
}
type FormState = typeof emptyForm
type FormErrors = Partial<Record<"name" | "description" | "price" | "category", string>>

const toggles: { name: "is_spicy" | "vegan_option" | "is_swagat_favorite"; label: string }[] = [
  { name: "is_swagat_favorite", label: "Swagat favorite" },
  { name: "is_spicy", label: "Spicy" },
  { name: "vegan_option", label: "Vegan" },
]

const outlineBtn = "border-[#c7ad78]/50 text-[#370a06] hover:bg-[#c7ad78]/15"
const primaryBtn = "bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
const inputCls =
  "border-[#c7ad78]/50 bg-[#fffdf8] text-[#370a06] placeholder:text-[#9b8068] focus-visible:ring-[#9b552d]"
// Solid backgrounds for every floating surface, so they never depend on theme tokens being defined.
const popoverCls = "border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] shadow-xl"
const itemCls = "focus:bg-[#c7ad78]/20 focus:text-[#370a06]"

const getImageUrl = (imagePath: string): string => {
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) return imagePath

  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
  const fullPath = imagePath.startsWith("images/products/") ? imagePath : `images/products/${imagePath}`
  return `${base}/${fullPath}`
}

const toNumber = (v: number | string | null | undefined) => {
  const n = typeof v === "string" ? Number.parseFloat(v) : (v ?? 0)
  return Number.isFinite(n) ? n : 0
}
const peso = (v: number | string | null | undefined) =>
  `₱${toNumber(v).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const formatDate = (iso: string, long = false) =>
  new Date(iso).toLocaleDateString("en-US", { month: long ? "long" : "short", day: "2-digit", year: "numeric" })

const hasDiscount = (p: Product) =>
  p.discounted_price !== null &&
  p.discounted_price !== undefined &&
  p.discounted_price !== "" &&
  toNumber(p.discounted_price) > 0 &&
  toNumber(p.discounted_price) < toNumber(p.price)

const isSwagatFavorite = (p: Product) => Boolean(p.is_swagat_favorite)

const DESCRIPTION_PREVIEW_LENGTH = 160

function createDescriptionPreview(value: string) {
  const normalized = value.replace(/\s+/g, " ").trim()
  if (normalized.length <= DESCRIPTION_PREVIEW_LENGTH) return normalized

  const excerpt = normalized.slice(0, DESCRIPTION_PREVIEW_LENGTH - 1)
  const wordBoundary = excerpt.lastIndexOf(" ")
  return `${excerpt.slice(0, wordBoundary > 0 ? wordBoundary : excerpt.length).trimEnd()}…`
}

function createMetaDescription(fullDescription: string, shortDescription: string) {
  return createDescriptionPreview(fullDescription || shortDescription)
}

function productToForm(p: Product): FormState {
  const slug = p.slug || slugifyDishName(p.name || "")
  return {
    name: p.name || "",
    description: p.description || "",
    price: p.price !== null && p.price !== undefined ? String(p.price) : "",
    category: p.category || "",
    is_spicy: !!p.is_spicy,
    is_swagat_favorite: isSwagatFavorite(p),
    vegan_option: !!p.vegan_option,
    spice_level: p.spice_level || "Mild",
    full_description: p.full_description || "",
    allergens: p.allergens || "",
    discounted_price: p.discounted_price?.toString() || "",
    slug,
    meta_title: p.meta_title || "",
    meta_description: p.meta_description || "",
    canonical_url: p.canonical_url || canonicalDishUrl(slug),
    og_image: p.og_image || "",
  }
}

function AppSelect({
  value,
  onValueChange,
  options,
  placeholder,
  className,
  id,
  disabled,
  invalid,
  label,
}: {
  value: string
  onValueChange: (v: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  className?: string
  id?: string
  disabled?: boolean
  invalid?: boolean
  label?: string
}) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} aria-invalid={invalid} className={cn(inputCls, className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={popoverCls}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className={itemCls}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function FormModal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  children: ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1a0806]/70 backdrop-blur-sm" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] shadow-2xl outline-none">
          <header className="shrink-0 border-b border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-4 pr-14">
            <DialogPrimitive.Title className="font-serif text-xl font-semibold text-[#370a06]">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Description className="mt-1 text-sm text-[#7a6350]">{description}</DialogPrimitive.Description>
          </header>
          {children}
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute right-4 top-4 rounded-md p-1.5 text-[#7a6350] transition-colors hover:bg-[#c7ad78]/20 hover:text-[#370a06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function Thumb({ product, size }: { product: Product; size: number }) {
  return (
    <div
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#c7ad78]/30 bg-[#f7f2e8] text-center"
      style={{ width: size, height: size }}
    >
      {product.image ? (
        <Image src={getImageUrl(product.image)} alt={product.name} fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span className="px-1 text-[9px] font-semibold leading-tight text-[#9b552d]">{product.name}</span>
      )}
    </div>
  )
}

function PropertyBadges({ p, showLabels = true }: { p: Product; showLabels?: boolean }) {
  const favorite = isSwagatFavorite(p)
  const none = !favorite && !p.is_spicy && !p.vegan_option
  if (none) return <span className="text-xs text-[#9b8068]">—</span>

  return (
    <div className="flex flex-wrap gap-1">
      {favorite && (
        <Badge variant="secondary" className="gap-1 bg-[#c7ad78]/30 px-1.5 text-xs font-medium text-[#5c3d0e]">
          <Star className="h-3 w-3" />
          {showLabels && "Swagat Favorite"}
        </Badge>
      )}
      {p.is_spicy && (
        <Badge variant="secondary" className="gap-1 bg-[#9b2c1f]/10 px-1.5 text-xs font-medium text-[#9b2c1f]">
          <Flame className="h-3 w-3" />
          {showLabels && (p.spice_level || "Mild")}
        </Badge>
      )}
      {p.vegan_option && (
        <Badge variant="secondary" className="gap-1 bg-green-700/10 px-1.5 text-xs font-medium text-green-800">
          <Leaf className="h-3 w-3" />
          {showLabels && "Vegan"}
        </Badge>
      )}
    </div>
  )
}

function PriceText({ p, className }: { p: Product; className?: string }) {
  return hasDiscount(p) ? (
    <span className={cn("tabular-nums", className)}>
      <span className="font-semibold text-[#370a06]">{peso(p.discounted_price)}</span>{" "}
      <span className="text-xs text-[#9b8068] line-through">{peso(p.price)}</span>
    </span>
  ) : (
    <span className={cn("font-semibold tabular-nums text-[#370a06]", className)}>{peso(p.price)}</span>
  )
}

function RowActions({
  product,
  onEdit,
  onDelete,
}: {
  product: Product
  onView?: (p: Product) => void
  onEdit: (p: Product) => void
  onDelete: (p: Product) => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation() // don't also open the details dialog
          onEdit(product)
        }}
        aria-label={`Edit ${product.name}`}
        className="h-8 w-8 text-[#370a06] hover:bg-[#c7ad78]/20"
      >
        <Edit className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation()
          onDelete(product) // opens the confirmation dialog
        }}
        aria-label={`Delete ${product.name}`}
        className="h-8 w-8 text-red-700 hover:bg-red-50 hover:text-red-700"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}

function ProductCard({
  product,
  onView,
  onEdit,
  onDelete,
}: {
  product: Product
  onView: (p: Product) => void
  onEdit: (p: Product) => void
  onDelete: (p: Product) => void
}) {
  return (
    <article
      onClick={() => onView(product)}
      className="flex min-w-0 cursor-pointer gap-3 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-3 transition-all hover:border-[#c7ad78] hover:bg-[#f7f2e8]/50"
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-[#370a06]">{product.name}</h3>
            <p className="text-xs text-[#7a6350]">{product.category}</p>
          </div>
          <RowActions product={product} onView={onView} onEdit={onEdit} onDelete={onDelete} />
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <PriceText p={product} className="text-sm" />
          <PropertyBadges p={product} showLabels={false} />
        </div>
      </div>
    </article>
  )
}

function Kpi({ label, value, note, dark = false }: { label: string; value: string; note: string; dark?: boolean }) {
  return (
    <div className={cn("p-5 sm:p-6", dark ? "bg-[#370a06] text-[#f3e8d6]" : "bg-[#fffdf8]")}>
      <p className={cn("text-sm", dark ? "text-[#e9dfd0]/70" : "text-[#7a6350]")}>{label}</p>
      <p className={cn("mt-2 font-serif text-2xl font-semibold sm:text-3xl", dark ? "text-[#f2d69b]" : "text-[#370a06]")}>
        {value}
      </p>
      <p className={cn("mt-1 text-xs", dark ? "text-[#e9dfd0]/70" : "text-[#9b8068]")}>{note}</p>
    </div>
  )
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string
  sortKey: SortKey
  sort: { key: SortKey; dir: SortDir }
  onSort: (k: SortKey) => void
  className?: string
}) {
  const active = sort.key === sortKey
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("px-4 py-3 text-left", className)}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1.5 font-medium text-[#370a06] hover:text-[#9b552d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
      >
        {label}
        <Icon className={cn("h-3.5 w-3.5", !active && "opacity-40")} />
      </button>
    </th>
  )
}

function PageSkeleton() {
  const bone = "animate-pulse rounded bg-[#c7ad78]/25"
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6" aria-busy="true" aria-label="Loading products">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#c7ad78]/30 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-[#fffdf8] p-5">
            <div className={cn(bone, "h-4 w-1/2")} />
            <div className={cn(bone, "mt-3 h-7 w-2/3")} />
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <div className={cn(bone, "h-10 flex-1")} />
        <div className={cn(bone, "h-10 w-36")} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex gap-3 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-3">
            <div className={cn(bone, "h-[88px] w-[88px]")} />
            <div className="flex-1 space-y-2">
              <div className={cn(bone, "h-4 w-2/3")} />
              <div className={cn(bone, "h-3 w-1/3")} />
              <div className={cn(bone, "h-4 w-1/4")} />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] lg:block">
        <div className="h-11 bg-[#f7f2e8]" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-t border-[#c7ad78]/25 px-4 py-3">
            <div className={cn(bone, "h-12 w-12")} />
            <div className={cn(bone, "h-4 w-48")} />
            <div className={cn(bone, "ml-auto h-4 w-24")} />
            <div className={cn(bone, "h-4 w-20")} />
          </div>
        ))}
      </div>
    </div>
  )
}

function FormField({ label, htmlFor, error, hint, children }: { label: string; htmlFor?: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium text-[#370a06]">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-[#7a6350]">{hint}</p>}
      {error && <p className="text-xs text-[#9b2c1f]">{error}</p>}
    </div>
  )
}

export default function ProductsAdminPage() {
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const hasLoadedRef = useRef(false)

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // search / filter / sort / pagination
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [property, setProperty] = useState<PropertyFilter>("all")
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "created_at", dir: "desc" })
  const [pageSize, setPageSize] = useState("10")
  const [page, setPage] = useState(1)

  // overlays
  const [viewing, setViewing] = useState<Product | null>(null)
  const [toDelete, setToDelete] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)

  // add / edit form (one modal for both)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [loadingEdit, setLoadingEdit] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const busy = isSaving || loadingEdit

  /* ---------- data ---------- */

  const fetchProducts = useCallback(async () => {
    const initial = !hasLoadedRef.current
    if (initial) setLoading(true)
    setLoadError(null)

    try {
      const response = await fetch("/api/product?paginate=false")
      const result = await response.json()
      if (!response.ok) throw new Error(`Request failed (${response.status})`)
      if (!Array.isArray(result)) throw new Error("The product list response was invalid.")

      setProducts(result)
      hasLoadedRef.current = true
    } catch (error: unknown) {
      const message = getUserFriendlyErrorMessage(error, "Unable to load products.")
      if (initial) setLoadError(message)
      else toast({ variant: "destructive", title: "Refresh failed", description: message })
    } finally {
      if (initial) setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void fetchProducts()
  }, [fetchProducts])

  const kpis = useMemo(() => {
    const total = products.length
    const avg = total ? products.reduce((n, p) => n + toNumber(p.price), 0) / total : 0
    return {
      total,
      categories: new Set(products.map((p) => p.category).filter(Boolean)).size,
      favorites: products.filter(isSwagatFavorite).length,
      avg,
    }
  }, [products])

  const categoryOptions = useMemo(
    () => Array.from(new Set([...categories, ...products.map((p) => p.category).filter(Boolean)])),
    [products]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    const list = products.filter((p) => {
      if (category !== "all" && p.category !== category) return false
      if (property === "favorite" && !isSwagatFavorite(p)) return false
      if (property === "spicy" && !p.is_spicy) return false
      if (property === "vegan" && !p.vegan_option) return false
      if (q && !`${p.name} ${p.category} ${p.description ?? ""}`.toLowerCase().includes(q)) return false
      return true
    })

    const dir = sort.dir === "asc" ? 1 : -1
    return [...list].sort((a, b) => {
      switch (sort.key) {
        case "price":
          return (toNumber(a.price) - toNumber(b.price)) * dir
        case "created_at":
          return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir
        default:
          return String(a[sort.key] ?? "").localeCompare(String(b[sort.key] ?? "")) * dir
      }
    })
  }, [products, search, category, property, sort])

  const size = pageSize === "all" ? Math.max(filtered.length, 1) : parseInt(pageSize, 10)
  const totalPages = Math.max(1, Math.ceil(filtered.length / size))
  const currentPage = Math.min(page, totalPages)
  const startIndex = (currentPage - 1) * size
  const pageRows = filtered.slice(startIndex, startIndex + size)
  const activeFilters = (category !== "all" ? 1 : 0) + (property !== "all" ? 1 : 0) + (search.trim() ? 1 : 0)

  useEffect(() => {
    setPage(1)
  }, [search, category, property, sort, pageSize])

  const clearFilters = () => {
    setSearch("")
    setCategory("all")
    setProperty("all")
  }

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }))

  const resetForm = () => {
    setForm(emptyForm)
    setFormErrors({})
    setSelectedImage(null)
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const openCreate = () => {
    resetForm()
    setEditing(null)
    setIsFormOpen(true)
  }

  const closeForm = () => {
    if (isSaving) return
    setIsFormOpen(false)
    setEditing(null)
    setLoadingEdit(false)
    resetForm()
  }

  const openEdit = async (p: Product) => {
    setViewing(null)
    resetForm()
    setEditing(p)
    setForm(productToForm(p))
    setIsFormOpen(true)
    setLoadingEdit(true)

    // fetch the full record so SEO fields are never saved back blank
    try {
      const response = await fetch(`/api/product/${p.id}`)
      if (!response.ok) throw new Error(`Request failed (${response.status})`)
      const detail: Product = await response.json()
      setEditing(detail)
      setForm(productToForm(detail))
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: "Couldn’t load product details",
        description: getUserFriendlyErrorMessage(error, "Close this window and try again."),
      })
      setIsFormOpen(false)
      setEditing(null)
      resetForm()
    } finally {
      setLoadingEdit(false)
    }
  }

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev) => {
      if (name === "full_description") {
        const updateShortDescription =
          !prev.description || prev.description === createDescriptionPreview(prev.full_description)
        const updateMetaDescription =
          !prev.meta_description ||
          prev.meta_description === createMetaDescription(prev.full_description, prev.description)
        const description = updateShortDescription ? createDescriptionPreview(value) : prev.description

        return {
          ...prev,
          full_description: value,
          ...(updateShortDescription ? { description } : {}),
          ...(updateMetaDescription ? { meta_description: createMetaDescription(value, description) } : {}),
        }
      }

      if (name === "description") {
        const updateMetaDescription =
          !prev.meta_description ||
          prev.meta_description === createMetaDescription(prev.full_description, prev.description)

        return {
          ...prev,
          description: value,
          ...(updateMetaDescription ? { meta_description: createMetaDescription(prev.full_description, value) } : {}),
        }
      }

      if (name !== "name") return { ...prev, [name]: value }

      const nextSlug = slugifyDishName(value)
      const updateSlug = !prev.slug || prev.slug === slugifyDishName(prev.name)
      const updateCanonical = !prev.canonical_url || prev.canonical_url === canonicalDishUrl(prev.slug)
      const updateMetaTitle = !prev.meta_title || prev.meta_title === prev.name
      return {
        ...prev,
        name: value,
        ...(updateMetaTitle ? { meta_title: value } : {}),
        ...(updateSlug ? { slug: nextSlug } : {}),
        ...(updateCanonical && updateSlug ? { canonical_url: canonicalDishUrl(nextSlug) } : {}),
      }
    })
  }

  const handleSlugChange = (value: string) =>
    setForm((prev) => {
      const updateCanonical = !prev.canonical_url || prev.canonical_url === canonicalDishUrl(prev.slug)
      return { ...prev, slug: value, ...(updateCanonical ? { canonical_url: canonicalDishUrl(value) } : {}) }
    })

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedImage(file)
    const reader = new FileReader()
    reader.onload = () => setImagePreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const validate = (): FormErrors => {
    const errors: FormErrors = {}
    if (!form.name.trim()) errors.name = "Enter the dish name."
    if (!form.description.trim()) errors.description = "Add a short description."
    if (form.price === "" || toNumber(form.price) < 0) errors.price = "Enter a price of 0 or more."
    if (!form.category) errors.category = "Choose a category."
    return errors
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const errors = validate()
    setFormErrors(errors)
    const firstInvalid = (["name", "description", "price"] as const).find((k) => errors[k])
    if (firstInvalid) document.getElementById(firstInvalid)?.focus()
    if (Object.keys(errors).length) return

    setIsSaving(true)
    try {
      const body = new FormData()
      Object.entries(form).forEach(([key, value]) => body.append(key, String(value)))
      if (selectedImage) body.append("image", selectedImage)
      if (editing) body.append("_method", "PUT") // Laravel reads PUT via POST for file uploads

      const response = await fetch(editing ? `/api/product/${editing.id}` : "/api/product", { method: "POST", body })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || `Failed to ${editing ? "update" : "create"} product.`)

      toast({
        title: editing ? "Product updated" : "Product created",
        description: editing ? `${form.name.trim()} was saved.` : `${form.name.trim()} was added to the menu.`,
      })
      setIsSaving(false)
      setIsFormOpen(false)
      setEditing(null)
      resetForm()
      void fetchProducts()
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: editing ? "Couldn’t update product" : "Couldn’t create product",
        description: getUserFriendlyErrorMessage(error, "Something went wrong. Please try again."),
      })
    } finally {
      setIsSaving(false)
    }
  }

  /* ---------- delete ---------- */

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/product/${toDelete.id}`, { method: "DELETE" })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || "Failed to delete product.")

      setProducts((list) => list.filter((p) => p.id !== toDelete.id))
      toast({ title: "Product deleted", description: `${toDelete.name} was removed from the menu.` })
      setToDelete(null)
      void fetchProducts()
    } catch (error: unknown) {
      toast({
        variant: "destructive",
        title: "Couldn’t delete product",
        description: getUserFriendlyErrorMessage(error, "There was an error deleting the product."),
      })
    } finally {
      setDeleting(false)
    }
  }

  if (loading) return <PageSkeleton />

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <ErrorState title="Couldn’t load products" description={loadError} onRetry={fetchProducts} />
      </div>
    )
  }

  const previewSrc = imagePreview ?? (editing?.image ? getImageUrl(editing.image) : null)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#c7ad78]/30 xl:grid-cols-4">
        <Kpi dark label="Total dishes" value={kpis.total.toLocaleString()} note="On your menu" />
        <Kpi label="Categories" value={kpis.categories.toLocaleString()} note="With at least one dish" />
        <Kpi label="Swagat Favorites" value={kpis.favorites.toLocaleString()} note="Highlighted on the menu" />
        <Kpi label="Average price" value={peso(kpis.avg)} note="Across all dishes" />
      </div>

      {/* TOOLBAR */}
      <section className="space-y-3 rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b8068]" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, category or description"
              aria-label="Search products"
              className={cn("pl-9", inputCls)}
            />
          </div>
          <Button onClick={openCreate} className={primaryBtn}>
            <Plus className="mr-2 h-4 w-4" />
            Add product
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
          <AppSelect
            label="Filter by category"
            value={category}
            onValueChange={setCategory}
            options={[{ value: "all", label: "All categories" }, ...categoryOptions.map((c) => ({ value: c, label: c }))]}
            className="sm:w-44"
          />
          <AppSelect
            label="Filter by property"
            value={property}
            onValueChange={(v) => setProperty(v as PropertyFilter)}
            options={propertyOptions}
            className="sm:w-40"
          />

          {/* the table sorts from its headers; cards need this control */}
          <div className="col-span-2 sm:col-span-1 lg:hidden">
            <AppSelect
              label="Sort products"
              value={`${sort.key}:${sort.dir}`}
              onValueChange={(v) => {
                const [key, dir] = v.split(":")
                setSort({ key: key as SortKey, dir: dir as SortDir })
              }}
              options={sortOptions}
              className="sm:w-48"
            />
          </div>

          {activeFilters > 0 && (
            <Button variant="ghost" onClick={clearFilters} className="col-span-2 justify-self-start text-[#9b552d] hover:bg-[#c7ad78]/15 sm:col-span-1">
              <X className="mr-1.5 h-4 w-4" />
              Clear filters
            </Button>
          )}
        </div>
      </section>

      {/* RESULTS */}
      {filtered.length === 0 ? (
        <section className="flex flex-col items-center rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-14 text-center">
          <p className="font-serif text-lg font-semibold text-[#370a06]">
            {products.length === 0 ? "No products yet" : "No products match your filters"}
          </p>
          <p className="mt-1 text-sm text-[#7a6350]">
            {products.length === 0 ? "Add your first dish to start building the menu." : "Try a different search or clear the filters."}
          </p>
          <Button
            onClick={products.length === 0 ? openCreate : clearFilters}
            variant={products.length === 0 ? "default" : "outline"}
            className={cn("mt-4", products.length === 0 ? primaryBtn : outlineBtn)}
          >
            {products.length === 0 ? "Add product" : "Clear filters"}
          </Button>
        </section>
      ) : (
        <>
          {/* Mobile & tablet: cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {pageRows.map((p) => (
              <ProductCard key={p.id} product={p} onView={setViewing} onEdit={openEdit} onDelete={setToDelete} />
            ))}
          </div>

          {/* Laptop & desktop: table */}
          <div className="hidden overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-[#c7ad78]/30 bg-[#f7f2e8]">
                <tr>
                  <SortHeader label="Dish" sortKey="name" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Category" sortKey="category" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Price" sortKey="price" sort={sort} onSort={toggleSort} />
                  <th scope="col" className="px-4 py-3 text-left font-medium text-[#370a06]">
                    Properties
                  </th>
                  <SortHeader label="Added" sortKey="created_at" sort={sort} onSort={toggleSort} className="hidden xl:table-cell" />
                  <th scope="col" className="w-24 px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#c7ad78]/25">
                {pageRows.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setViewing(p)}
                    className="cursor-pointer transition-colors hover:bg-[#f7f2e8]/70"
                  >
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Thumb product={p} size={48} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setViewing(p)}
                            className="block max-w-[16rem] truncate text-left font-semibold text-[#370a06] hover:text-[#9b552d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
                          >
                            {p.name}
                          </button>
                          {p.is_spicy && <p className="text-xs text-[#7a6350]">{p.spice_level || "Mild"}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="border-[#c7ad78]/60 font-normal text-[#7a6350]">
                        {p.category}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <PriceText p={p} />
                    </td>
                    <td className="px-4 py-3">
                      <PropertyBadges p={p} />
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-[#7a6350] xl:table-cell">{formatDate(p.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <RowActions product={p} onView={setViewing} onEdit={openEdit} onDelete={setToDelete} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-[#7a6350]">
              <span>
                Showing {startIndex + 1}–{Math.min(startIndex + size, filtered.length)} of {filtered.length}
                {activeFilters > 0 && products.length !== filtered.length ? ` (filtered from ${products.length})` : ""}
              </span>
              <span className="flex items-center gap-2">
                <label htmlFor="page-size">Per page</label>
                <AppSelect id="page-size" value={pageSize} onValueChange={setPageSize} options={pageSizeOptions} className="h-8 w-[76px]" />
              </span>
            </div>

            {totalPages > 1 && (
              <nav aria-label="Pagination" className="flex items-center gap-1.5">
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(1)} disabled={currentPage === 1} aria-label="First page">
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="min-w-24 px-2 text-center text-sm tabular-nums text-[#370a06]">
                  Page {currentPage} of {totalPages}
                </span>
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className={cn("h-8 w-8", outlineBtn)} onClick={() => setPage(totalPages)} disabled={currentPage === totalPages} aria-label="Last page">
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </nav>
            )}
          </div>
        </>
      )}

      {/* PRODUCT DETAILS DIALOG */}
      <DialogPrimitive.Root
        open={!!viewing}
        onOpenChange={(open) => !open && setViewing(null)}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1a0806]/70 backdrop-blur-sm" />

          <DialogPrimitive.Content
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] shadow-2xl outline-none"
          >
            {viewing && (
              <>
                {/* HEADER */}
                <header className="shrink-0 border-b border-[#c7ad78]/30 px-6 py-4 pr-14">
                  <DialogPrimitive.Title className="font-serif text-xl font-semibold text-[#370a06]">
                    {viewing.name}
                  </DialogPrimitive.Title>

                  <DialogPrimitive.Description className="mt-1 text-sm text-[#7a6350]">
                    {viewing.category}
                  </DialogPrimitive.Description>
                </header>

                {/* CLOSE BUTTON */}
                <DialogPrimitive.Close
                  aria-label="Close"
                  className="absolute right-4 top-4 rounded-md p-1.5 text-[#7a6350] transition-colors hover:bg-[#c7ad78]/20 hover:text-[#370a06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9b552d]"
                >
                  <X className="h-4 w-4" />
                </DialogPrimitive.Close>

                {/* CONTENT */}
                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
                  {/* PRODUCT IMAGE */}
                  <div className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#f7f2e8] text-center">
                    {viewing.image ? (
                      <Image
                        src={getImageUrl(viewing.image)}
                        alt={viewing.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 640px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="font-serif text-xl font-semibold text-[#9b552d]">
                        {viewing.name}
                      </span>
                    )}
                  </div>

                  {/* PRICE AND PROPERTIES */}
                  <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium text-[#7a6350]">
                        Price
                      </dt>
                      <dd className="mt-1">
                        <PriceText p={viewing} className="text-base" />
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium text-[#7a6350]">
                        Properties
                      </dt>
                      <dd className="mt-1">
                        <PropertyBadges p={viewing} />
                      </dd>
                    </div>

                    {viewing.is_spicy && (
                      <div>
                        <dt className="text-xs font-medium text-[#7a6350]">
                          Spice level
                        </dt>
                        <dd className="mt-1 text-[#370a06]">
                          {viewing.spice_level || "Mild"}
                        </dd>
                      </div>
                    )}

                    {viewing.vegan_option && (
                      <div>
                        <dt className="text-xs font-medium text-[#7a6350]">
                          Vegan
                        </dt>
                        <dd className="mt-1 text-[#370a06]">
                          Option available
                        </dd>
                      </div>
                    )}

                    <div>
                      <dt className="text-xs font-medium text-[#7a6350]">
                        Added
                      </dt>
                      <dd className="mt-1 text-[#370a06]">
                        {formatDate(viewing.created_at, true)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs font-medium text-[#7a6350]">
                        Last updated
                      </dt>
                      <dd className="mt-1 text-[#370a06]">
                        {formatDate(viewing.updated_at, true)}
                      </dd>
                    </div>
                  </dl>

                  {/* DESCRIPTION */}
                  <div>
                    <h4 className="text-xs font-medium text-[#7a6350]">
                      Description
                    </h4>
                    <p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#f7f2e8] p-4 text-sm leading-relaxed text-[#370a06]">
                      {viewing.full_description || viewing.description}
                    </p>
                  </div>

                  {/* ALLERGENS */}
                  {viewing.allergens && (
                    <div>
                      <h4 className="text-xs font-medium text-[#7a6350]">
                        Allergens
                      </h4>
                      <p className="mt-2 text-sm text-[#370a06]">
                        {viewing.allergens}
                      </p>
                    </div>
                  )}
                </div>

                {/* FOOTER ACTIONS */}
                <footer className="flex shrink-0 gap-2 border-t border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-4">
                  <Button
                    className={cn("flex-1", primaryBtn)}
                    onClick={() => void openEdit(viewing)}
                  >
                    <Edit className="mr-2 h-4 w-4" />
                    Edit product
                  </Button>

                  <Button
                    variant="outline"
                    className="border-red-300 text-red-700 hover:bg-red-50"
                    onClick={() => {
                      setToDelete(viewing)
                      setViewing(null)
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete product</span>
                  </Button>
                </footer>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* DELETE CONFIRMATION */}
      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && !deleting && setToDelete(null)}>
        <AlertDialogContent className="border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete && `“${toDelete.name}” will be permanently removed from the menu. This can’t be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className={outlineBtn}>
              Keep product
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void confirmDelete()
              }}
              className="bg-red-700 text-white hover:bg-red-800"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {deleting ? "Deleting…" : "Delete product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ADD / EDIT (one modal) */}
      <FormModal
        open={isFormOpen}
        onOpenChange={(open) => !open && closeForm()}
        title={editing ? "Edit product" : "Add product"}
        description={
          editing
            ? `Product #${editing.id} · Added ${formatDate(editing.created_at)} · Updated ${formatDate(editing.updated_at)}`
            : "Fill in the details for the new menu item."
        }
      >
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div className="relative min-h-0 flex-1 space-y-6 overflow-y-auto bg-[#fffdf8] px-6 py-5">
            {loadingEdit && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#fffdf8]/80" role="status" aria-label="Loading product details">
                <Loader2 className="h-6 w-6 animate-spin text-[#370a06]" />
              </div>
            )}

            <fieldset disabled={busy} className="min-w-0 space-y-4">
              <FormField label="Name" htmlFor="name" error={formErrors.name}>
                <Input id="name" name="name" value={form.name} onChange={handleFormChange} placeholder="e.g., Mutton dun Biryani" aria-invalid={!!formErrors.name} className={inputCls} />
              </FormField>

              <FormField label="Full description" htmlFor="full_description">
                <Textarea id="full_description" name="full_description" rows={3} value={form.full_description} onChange={handleFormChange} placeholder="Ingredients, preparation and serving details" className={cn("resize-none", inputCls)} />
              </FormField>

              <FormField
                label="Short description"
                htmlFor="description"
                error={formErrors.description}
                hint="Auto-filled from the full description; edit to customize."
              >
                <Textarea id="description" name="description" rows={2} value={form.description} onChange={handleFormChange} placeholder="Shown in menu listings" aria-invalid={!!formErrors.description} className={cn("resize-none", inputCls)} />
              </FormField>

              <FormField label="Allergens" htmlFor="allergens">
                <Input id="allergens" name="allergens" value={form.allergens} onChange={handleFormChange} placeholder="e.g., dairy, wheat" className={inputCls} />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Price (₱)" htmlFor="price" error={formErrors.price}>
                  <Input id="price" name="price" type="number" step="0.01" min="0" value={form.price} onChange={handleFormChange} placeholder="0.00" aria-invalid={!!formErrors.price} className={inputCls} />
                </FormField>
                <FormField label="Discounted price (₱)" htmlFor="discounted_price">
                  <Input id="discounted_price" name="discounted_price" type="number" step="0.01" min="0" value={form.discounted_price} onChange={handleFormChange} placeholder="Optional" className={inputCls} />
                </FormField>
                <FormField label="Category" error={formErrors.category}>
                  <AppSelect
                    value={form.category}
                    onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                    options={categoryOptions.map((c) => ({ value: c, label: c }))}
                    placeholder="Select category"
                    invalid={!!formErrors.category}
                    label="Category"
                  />
                </FormField>
              </div>

              <FormField label="Dish image" htmlFor="image">
                <div className="flex min-w-0 items-center gap-3">
                  <Input id="image" ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className={cn("min-w-0 flex-1", inputCls)} />
                  <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className={outlineBtn}>
                    <Upload className="mr-2 h-4 w-4" /> {selectedImage || editing?.image ? "Replace" : "Browse"}
                  </Button>
                </div>
                {(previewSrc || form.name.trim()) && (
                  <div className="relative mt-2 h-24 w-24 overflow-hidden rounded-lg border border-[#c7ad78]/40 bg-[#f7f2e8]">
                    {previewSrc ? (
                      <Image src={previewSrc} alt="Dish image preview" fill sizes="96px" unoptimized={!!imagePreview} className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center px-1 text-center text-[9px] font-semibold leading-tight text-[#9b552d]">
                        {form.name}
                      </span>
                    )}
                  </div>
                )}
              </FormField>

              <div className="grid gap-2 sm:grid-cols-2">
                {toggles.map((t) => (
                  <label key={t.name} htmlFor={t.name} className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#c7ad78]/40 bg-[#fffdf8] px-3 py-2.5 text-sm text-[#370a06]">
                    <Switch id={t.name} checked={form[t.name]} onCheckedChange={(checked) => setForm((f) => ({ ...f, [t.name]: checked }))} />
                    {t.label}
                  </label>
                ))}
                {form.is_spicy && (
                  <div className="flex min-w-0 items-center justify-between gap-4 px-3">
                    <span className="shrink-0 text-sm font-medium text-[#2a0d09]">
                      Spice level
                    </span>

                    <div className="w-48">
                      <AppSelect
                        value={form.spice_level}
                        onValueChange={(v) =>
                          setForm((f) => ({
                            ...f,
                            spice_level: v as FormState["spice_level"],
                          }))
                        }
                        options={spiceOptions}
                        label="Spice level"
                      />
                    </div>
                  </div>
                )}
              </div>
            </fieldset>

            <fieldset disabled={busy} className="min-w-0 space-y-4 rounded-lg border border-[#c7ad78]/40 bg-[#f7f2e8] p-4">
              <legend className="px-1 uppercase text-base font-bold text-[#370a06]">Search and sharing</legend>
              <FormField label="URL slug" htmlFor="slug">
                <Input id="slug" value={form.slug} onChange={(e) => handleSlugChange(e.target.value)} placeholder="Generated from the dish name" className={inputCls} />
              </FormField>
              <FormField label="Meta title" htmlFor="meta_title" hint="Auto-filled from the dish name; edit to customize.">
                <Input id="meta_title" name="meta_title" value={form.meta_title} onChange={handleFormChange} className={inputCls} />
              </FormField>
              <FormField label="Meta description" htmlFor="meta_description" hint="Auto-filled from the full description; edit to customize.">
                <Textarea id="meta_description" name="meta_description" rows={2} value={form.meta_description} onChange={handleFormChange} className={cn("resize-none", inputCls)} />
              </FormField>
              <FormField label="Canonical URL" htmlFor="canonical_url">
                <Input id="canonical_url" name="canonical_url" type="url" value={form.canonical_url} onChange={handleFormChange} placeholder="Generated from the slug" className={inputCls} />
              </FormField>
              <FormField label="Open Graph image URL" htmlFor="og_image">
                <Input id="og_image" name="og_image" type="url" value={form.og_image} onChange={handleFormChange} placeholder="https://…" className={inputCls} />
              </FormField>
            </fieldset>
          </div>

          <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#c7ad78]/30 bg-[#fffdf8] px-6 py-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" disabled={isSaving} onClick={closeForm} className={outlineBtn}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className={primaryBtn}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? (editing ? "Saving…" : "Creating…") : editing ? "Save changes" : "Create product"}
            </Button>
          </footer>
        </form>
      </FormModal>
    </div>
  )
}