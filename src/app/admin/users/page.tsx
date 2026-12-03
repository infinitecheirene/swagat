"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Eye,
  Search,
  Loader2,
  ArrowUpDown,
  Mail,
  Phone,
  MapPin,
  Calendar,
  UserCheck,
  UsersIcon,
  ShoppingBag,
  UserX,
  Send,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useCallback, useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type RowSelectionState,
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
} from "@tanstack/react-table"
import { Checkbox } from "@/components/ui/checkbox"

// User data types
interface User {
  id: number
  name: string
  email: string
  phone?: string
  address?: string
  city?: string
  zip_code?: string
  role: string
  created_at: string
  updated_at: string
}

interface UsersResponse {
  success: boolean
  data: User[]
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
  message?: string
}

interface Order {
  id: number
  order_number: string
  user_id: number
  customer_name: string
  customer_email: string
  customer_phone: string
  delivery_address: string
  delivery_city: string
  delivery_zip_code: string
  payment_method: string
  status: "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled"
  subtotal: number
  delivery_fee: number
  total_amount: number
  notes?: string
  receipt_file?: string
  items: OrderItem[]
  created_at: string
  updated_at: string
}

interface OrderItem {
  id: number
  name: string
  description: string
  price: number
  quantity: number
  category: string
  is_spicy: boolean
  vegan_option: boolean
  image_url: string
}

function UsersSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl animate-pulse space-y-6" aria-busy="true" aria-label="Loading customers">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="h-3 w-28 rounded bg-[#c7ad78]/30" />
          <div className="h-9 w-56 rounded bg-[#c7ad78]/35" />
          <div className="h-4 w-72 max-w-full rounded bg-[#c7ad78]/25" />
        </div>
        <div className="h-16 w-full rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8] sm:w-48" />
      </div>
      <div className="overflow-hidden rounded-xl border border-[#c7ad78]/30 bg-[#fffdf8]">
        <div className="h-20 border-b border-[#c7ad78]/25 bg-[#f7f2e8]" />
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex h-[4.5rem] items-center gap-5 border-b border-[#c7ad78]/15 px-5 last:border-0">
            <div className="h-4 w-4 rounded bg-[#c7ad78]/25" />
            <div className="h-4 w-12 rounded bg-[#c7ad78]/25" />
            <div className="h-4 flex-1 rounded bg-[#c7ad78]/25" />
            <div className="hidden h-4 w-24 rounded bg-[#c7ad78]/20 sm:block" />
            <div className="h-8 w-16 rounded bg-[#c7ad78]/20" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function UsersAdminPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [totalCustomers, setTotalCustomers] = useState(0)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const { toast } = useToast()
  const router = useRouter()

  const [userOrders, setUserOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [showOrdersDialog, setShowOrdersDialog] = useState(false)
  const [showEmailDialog, setShowEmailDialog] = useState(false)
  const [emailSubject, setEmailSubject] = useState("")
  const [emailMessage, setEmailMessage] = useState("")
  const [sendingEmail, setSendingEmail] = useState(false)
  const [showDeactivateDialog, setShowDeactivateDialog] = useState(false)
  const [userToDeactivate, setUserToDeactivate] = useState<User | null>(null)
  const [deactivatingUser, setDeactivatingUser] = useState(false)

  // DataTable states
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [globalFilter, setGlobalFilter] = useState("")

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem("auth_token")

      if (!token) {
        toast({
          variant: "destructive",
          title: "Authentication Required",
          description: "Please log in to access users.",
        })
        router.push("/login")
        return
      }

      const params = new URLSearchParams({
        page: String(page),
        per_page: "100",
      })
      if (searchQuery) params.set("search", searchQuery)

      const response = await fetch(`/api/users?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem("auth_token")
          router.push("/login")
          return
        }
        throw new Error(`HTTP ${response.status}`)
      }

      const result = (await response.json()) as UsersResponse

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "The user service returned invalid data.")
      }

      setUsers(result.data)
      setTotalCustomers(result.meta?.total ?? result.data.length)
      setLastPage(Math.max(1, result.meta?.last_page ?? 1))
    } catch (error) {
      console.error("Failed to fetch users:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load customers.",
      })
      setUsers([])
      setTotalCustomers(0)
      setLastPage(1)
    } finally {
      setLoading(false)
    }
  }, [page, router, searchQuery, toast])

  useEffect(() => {
    void fetchUsers()
  }, [fetchUsers])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchQuery(globalFilter.trim())
      setPage(1)
    }, 350)

    return () => clearTimeout(timeoutId)
  }, [globalFilter])

  const fetchUserOrders = async (userId: number) => {
    try {
      setLoadingOrders(true)
      const token = localStorage.getItem("auth_token")

      if (!token) {
        toast({
          variant: "destructive",
          title: "Authentication Required",
          description: "Please log in to view orders.",
        })
        return
      }

      const response = await fetch(`/api/orders?user_id=${userId}&per_page=100`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const result = await response.json()
      console.log("[v0] Orders fetched for user:", userId, result)

      if (result.success) {
        const ordersData = Array.isArray(result.data) ? result.data : result.data?.data || []
        setUserOrders(ordersData)
      } else {
        throw new Error(result.message || "Failed to fetch orders")
      }
    } catch (error) {
      console.error("[v0] Failed to fetch orders:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load user orders.",
      })
      setUserOrders([])
    } finally {
      setLoadingOrders(false)
    }
  }

  const handleViewOrders = (user: User) => {
    setSelectedUser(user)
    setShowOrdersDialog(true)
    fetchUserOrders(user.id)
  }

  const handleSendEmail = (user: User) => {
    setSelectedUser(user)
    setEmailSubject("")
    setEmailMessage("")
    setShowEmailDialog(true)
  }

  const sendEmail = async () => {
    if (!selectedUser || !emailSubject || !emailMessage) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please fill in both subject and message.",
      })
      return
    }

    try {
      setSendingEmail(true)
      const token = localStorage.getItem("auth_token")

      if (!token) {
        toast({
          variant: "destructive",
          title: "Authentication Required",
          description: "Please log in to send emails.",
        })
        return
      }

      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: selectedUser.email,
          subject: emailSubject,
          message: emailMessage,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }))
        throw new Error(errorData.message || `HTTP ${response.status}`)
      }

      const result = await response.json()

      toast({
        title: "Email Sent",
        description: `Email successfully sent to ${selectedUser.name}`,
      })

      setShowEmailDialog(false)
      setEmailSubject("")
      setEmailMessage("")
    } catch (error) {
      console.error("[v0] Failed to send email:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send email.",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  const handleDeactivateUser = (user: User) => {
    setUserToDeactivate(user)
    setShowDeactivateDialog(true)
  }

  const deactivateUser = async () => {
    if (!userToDeactivate) return

    try {
      setDeactivatingUser(true)
      const token = localStorage.getItem("auth_token")

      if (!token) {
        toast({
          variant: "destructive",
          title: "Authentication Required",
          description: "Please log in to deactivate users.",
        })
        return
      }

      const response = await fetch(`/api/users/${userToDeactivate.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "deactivated",
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }))
        throw new Error(errorData.message || `HTTP ${response.status}`)
      }

      toast({
        title: "User Deactivated",
        description: `${userToDeactivate.name} has been deactivated successfully.`,
      })

      setShowDeactivateDialog(false)
      setUserToDeactivate(null)

      // Refresh the users list
      fetchUsers()
    } catch (error) {
      console.error("Failed to deactivate user:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to deactivate user.",
      })
    } finally {
      setDeactivatingUser(false)
    }
  }

  // Define columns for DataTable
  const columns: ColumnDef<User>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "id",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-normal text-[#5c4630] hover:bg-transparent hover:text-[#370a06]"
        >
          ID
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div className="font-semibold text-[#5c4630]">#{row.original.id}</div>,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-normal text-[#5c4630] hover:bg-transparent hover:text-[#370a06]"
        >
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="truncate font-medium text-[#370a06]">{row.original.name}</div>
          <div className="truncate text-xs text-[#7a6350]">{row.original.email}</div>
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => <div className="text-sm text-[#5c4630]">{row.original.phone || "N/A"}</div>,
    },
    {
      accessorKey: "city",
      header: "City",
      cell: ({ row }) => <div className="text-sm text-[#5c4630]">{row.original.city || "N/A"}</div>,
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ row }) => (
        <Badge variant="outline" className="border-[#c7ad78]/70 bg-[#f7f2e8] text-xs text-[#5c4630]">
          {row.original.role}
        </Badge>
      ),
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="h-auto p-0 font-normal text-[#5c4630] hover:bg-transparent hover:text-[#370a06]"
        >
          Joined
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="text-sm text-[#5c4630]">
          {new Date(row.original.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
          })}
        </div>
      ),
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const user = row.original
        return (
          <div className="flex items-center gap-1">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`View ${user.name}`}
                  onClick={() => setSelectedUser(user)}
                  className="h-8 w-8 p-0 text-[#5c4630] hover:bg-[#f7f2e8] hover:text-[#370a06] sm:h-auto sm:w-auto sm:px-2"
                >
                  <Eye className="h-4 w-4" />
                  <span className="ml-1 sr-only sm:not-sr-only hidden sm:inline">View</span>
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full overflow-x-hidden overflow-y-auto border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] sm:max-w-2xl">
                {selectedUser && (
                  <>
                    <SheetHeader>
                      <SheetTitle className="break-words font-serif text-xl text-[#370a06]">
                        User details — {selectedUser.name}
                      </SheetTitle>
                      <SheetDescription className="text-[#7a6350]">Complete information for this customer.</SheetDescription>
                    </SheetHeader>
                    <div className="mt-6 space-y-6">
                      <Card className="overflow-hidden border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm">
                        <CardHeader className="border-b border-[#c7ad78]/25 bg-[#f7f2e8] px-4 py-4 sm:px-6">
                          <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#370a06]">
                            <UserCheck className="h-5 w-5 text-[#704d1a]" />
                            Personal Information
                          </h3>
                        </CardHeader>
                        <CardContent className="space-y-4 p-4 sm:p-6">
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <p className="text-sm font-medium text-[#7a6350]">Full name</p>
                              <p className="break-words font-medium text-[#370a06]">{selectedUser.name}</p>
                            </div>
                            <div>
                              <p className="mb-1 text-sm font-medium text-[#7a6350]">Role</p>
                              <Badge variant="outline" className="border-[#c7ad78]/70 bg-[#f7f2e8] text-[#5c4630]">
                                {selectedUser.role}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex min-w-0 items-start gap-2 text-sm">
                            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#8a6c38]" />
                            <p className="break-all text-[#3d3024]">{selectedUser.email}</p>
                          </div>
                          {selectedUser.phone && (
                            <div className="flex items-center gap-2 text-sm text-[#3d3024]">
                              <Phone className="h-4 w-4 shrink-0 text-[#8a6c38]" />
                              <p>{selectedUser.phone}</p>
                            </div>
                          )}
                          {selectedUser.address && (
                            <div className="flex items-start gap-2 text-sm text-[#3d3024]">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8a6c38]" />
                              <div>
                                <p className="break-words">{selectedUser.address}</p>
                                {selectedUser.city && selectedUser.zip_code && (
                                  <p className="text-[#7a6350]">
                                    {selectedUser.city}, {selectedUser.zip_code}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                          <div className="flex items-center gap-2 border-t border-[#c7ad78]/25 pt-4 text-sm">
                            <Calendar className="h-4 w-4 shrink-0 text-[#8a6c38]" />
                            <p className="text-[#6b5b4b]">
                              Joined on{" "}
                              {new Date(selectedUser.created_at).toLocaleDateString("en-US", {
                                month: "long",
                                day: "2-digit",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </>
                )}
              </SheetContent>
            </Sheet>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`More actions for ${user.name}`}
                  className="h-8 w-8 p-0 text-[#5c4630] hover:bg-[#f7f2e8] hover:text-[#370a06]"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>User Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleViewOrders(user)}>
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  View Orders
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleSendEmail(user)}>
                  <Send className="mr-2 h-4 w-4" />
                  Send Email
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-red-600" onClick={() => handleDeactivateUser(user)}>
                  <UserX className="mr-2 h-4 w-4" />
                  Deactivate User
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      },
    },
  ]

  // Initialize table instance
  const table = useReactTable({
    data: users,
    columns: columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: {
      columnFilters,
      globalFilter,
      rowSelection,
    },
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
  })

  if (loading) {
    return <UsersSkeleton />
  }

  return (
    <>
      <div className="mx-auto min-w-0 w-full max-w-7xl space-y-6">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#370a06] sm:text-3xl">Customer directory</h2>
            <p className="mt-1 text-sm text-[#7a6350]">Search and manage customer accounts, contact details, and orders.</p>
          </div>
          <Card className="w-full border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm sm:w-auto">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f7f2e8] text-[#704d1a]">
                <UsersIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-[#7a6350]">Total customers</p>
                <p className="text-xl font-semibold text-[#370a06]">{totalCustomers}</p>
              </div>
            </CardContent>
          </Card>
        </header>

        <Card className="min-w-0 overflow-hidden border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm">
          <CardHeader className="border-b border-[#c7ad78]/25 px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#370a06]">Customers</h3>
                <p className="mt-1 text-sm text-[#7a6350]">Find a customer by name, email, or contact details.</p>
              </div>
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a6c38]" aria-hidden="true" />
                <Input
                  type="search"
                  aria-label="Search customers"
                  placeholder="Search customers..."
                  value={globalFilter || ""}
                  onChange={(event) => setGlobalFilter(event.target.value)}
                  className="h-10 border-[#c7ad78]/50 bg-[#fffdf8] pl-9 text-[#370a06] placeholder:text-[#8b7b68] focus-visible:ring-[#9b552d]"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="min-w-0 p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="text-[#6b5b4b]" aria-live="polite">
                Showing <span className="font-semibold text-[#370a06]">{users.length}</span> of{" "}
                <span className="font-semibold text-[#370a06]">{totalCustomers}</span> customers
              </p>
              {globalFilter && (
                <p className="text-xs text-[#7a6350]">
                  Search: <span className="font-medium text-[#370a06]">{globalFilter}</span>
                </p>
              )}
            </div>
            <p className="mb-2 text-xs text-[#8b7b68] lg:hidden">Swipe the table horizontally to view additional details.</p>
            <div className="min-w-0 overflow-hidden rounded-lg border border-[#c7ad78]/35">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left lg:min-w-[800px]">
                  <thead className="bg-[#f7f2e8]">
                    <tr className="border-b border-[#c7ad78]/35">
                      {table.getHeaderGroups().map((headerGroup) =>
                        headerGroup.headers.map((header) => (
                          <th
                            key={header.id}
                            className={`p-3 text-xs font-semibold uppercase tracking-wide text-[#6b5b4b] sm:text-sm ${
                              ["phone", "city", "created_at"].includes(header.column.id) ? "hidden lg:table-cell" : ""
                            }`}
                          >
                            {header.isPlaceholder ? null : (
                              <div>
                                {typeof header.column.columnDef.header === "function"
                                  ? header.column.columnDef.header(header.getContext())
                                  : header.column.columnDef.header}
                              </div>
                            )}
                          </th>
                        )),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-[#c7ad78]/20 bg-[#fffdf8] transition-colors last:border-0 hover:bg-[#f7f2e8]/70"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td
                            key={cell.id}
                            className={`p-3 text-xs text-[#3d3024] sm:text-sm ${
                              ["phone", "city", "created_at"].includes(cell.column.id) ? "hidden lg:table-cell" : ""
                            }`}
                          >
                            {typeof cell.column.columnDef.cell === "function"
                              ? cell.column.columnDef.cell(cell.getContext())
                              : (cell.getValue() as React.ReactNode)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            {table.getRowModel().rows.length === 0 && (
              <div className="mt-4 rounded-xl border border-dashed border-[#c7ad78]/50 bg-[#f7f2e8]/50 px-5 py-12 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f1e8d8] text-[#704d1a]">
                  <UsersIcon className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-4 font-serif text-lg font-semibold text-[#370a06]">No customers found</p>
                {globalFilter && <p className="mt-1 text-sm text-[#7a6350]">Try a different name, email, or search term.</p>}
              </div>
            )}
          </CardContent>
        </Card>
        {lastPage > 1 && (
          <nav
            className="flex flex-col items-center justify-between gap-3 rounded-xl border border-[#c7ad78]/35 bg-[#fffdf8] p-3 sm:flex-row sm:p-4"
            aria-label="Customer pagination"
          >
            <Button
              variant="outline"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="w-full border-[#c7ad78]/60 text-[#370a06] hover:bg-[#f7f2e8] sm:w-auto"
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-sm text-[#6b5b4b]" aria-live="polite">
              Page {page} of {lastPage}
            </span>
            <Button
              variant="outline"
              onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
              disabled={page >= lastPage}
              className="w-full border-[#c7ad78]/60 text-[#370a06] hover:bg-[#f7f2e8] sm:w-auto"
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </nav>
        )}
      </div>

      <Dialog open={showOrdersDialog} onOpenChange={setShowOrdersDialog}>
        <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] overflow-y-auto border-[#c7ad78]/40 bg-[#fffdf8] p-4 text-[#370a06] sm:max-w-4xl sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-[#370a06]">Orders for {selectedUser?.name}</DialogTitle>
            <DialogDescription className="text-[#7a6350]">View all orders placed by this customer.</DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {loadingOrders ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#6b5b4b]" aria-live="polite">
                <Loader2 className="h-5 w-5 animate-spin text-[#9b552d]" />
                <span>Loading orders...</span>
              </div>
            ) : userOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#c7ad78]/50 bg-[#f7f2e8]/50 px-4 py-10 text-center text-[#6b5b4b]">
                <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-[#9b8068]" aria-hidden="true" />
                <p>No orders found for this customer.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {userOrders.map((order) => (
                  <Card key={order.id} className="overflow-hidden border-[#c7ad78]/35 bg-[#fffdf8] shadow-sm">
                    <CardContent className="p-4">
                      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <p className="font-serif text-lg font-semibold text-[#370a06]">Order #{order.order_number}</p>
                            <Badge
                              variant={
                                order.status === "delivered"
                                  ? "default"
                                  : order.status === "cancelled"
                                    ? "destructive"
                                    : "outline"
                              }
                            >
                              {order.status}
                            </Badge>
                          </div>
                          <div className="space-y-2 text-sm text-[#5c4630]">
                            <div className="flex items-start gap-2">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8a6c38]" />
                              <p className="break-words">{order.delivery_address}</p>
                            </div>
                            {order.delivery_city && (
                              <p className="ml-6 text-xs text-[#7a6350]">
                                {order.delivery_city}, {order.delivery_zip_code}
                              </p>
                            )}
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4 shrink-0 text-[#8a6c38]" />
                              <p>{order.customer_phone}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 shrink-0 text-[#8a6c38]" />
                              <p className="text-xs text-[#7a6350]">
                                {new Date(order.created_at).toLocaleDateString("en-US", {
                                  month: "long",
                                  day: "2-digit",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 rounded-lg bg-[#f7f2e8] p-3 sm:min-w-36 sm:text-right">
                          <p className="text-xl font-bold text-[#704d1a]">₱{order.total_amount.toFixed(2)}</p>
                          <p className="mt-1 text-xs text-[#7a6350]">Subtotal: ₱{order.subtotal.toFixed(2)}</p>
                          <p className="text-xs text-[#7a6350]">Delivery: ₱{order.delivery_fee.toFixed(2)}</p>
                          <Badge variant="outline" className="mt-2 border-[#c7ad78]/70 bg-[#fffdf8] text-xs text-[#5c4630]">
                            {order.payment_method}
                          </Badge>
                        </div>
                      </div>

                      {/* Order Items */}
                      {order.items && order.items.length > 0 && (
                        <div className="mt-4 border-t border-[#c7ad78]/25 pt-4">
                          <p className="mb-2 text-sm font-semibold text-[#5c4630]">Order items ({order.items.length})</p>
                          <div className="space-y-2">
                            {order.items.map((item, index) => (
                              <div key={index} className="flex flex-col gap-3 rounded-lg bg-[#f7f2e8] p-3 text-sm sm:flex-row sm:items-center">
                                <div className="min-w-0 flex-1">
                                  <p className="break-words font-medium text-[#370a06]">{item.name}</p>
                                  <p className="text-xs text-[#6b5b4b]">{item.description}</p>
                                  <div className="flex gap-1 mt-1">
                                    <Badge variant="outline" className="text-xs">
                                      {item.category}
                                    </Badge>
                                    {item.is_spicy && (
                                      <Badge variant="destructive" className="text-xs">
                                        Spicy
                                      </Badge>
                                    )}
                                    {item.vegan_option && (
                                      <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                                        Vegan
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-3 sm:block sm:shrink-0 sm:text-right">
                                  <div>
                                    <p className="font-medium text-[#370a06]">₱{item.price.toFixed(2)}</p>
                                    <p className="text-xs text-[#7a6350]">Qty: {item.quantity}</p>
                                  </div>
                                  <p className="font-semibold text-[#704d1a]">
                                    ₱{(item.price * item.quantity).toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Special Notes */}
                      {order.notes && (
                        <div className="mt-4 border-t border-[#c7ad78]/25 pt-4">
                          <p className="mb-1 text-sm font-semibold text-[#5c4630]">Special notes:</p>
                          <p className="whitespace-pre-wrap break-words rounded-lg bg-[#f7f2e8] p-3 text-sm text-[#5c4630]">{order.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent className="w-[calc(100vw-2rem)] border-[#c7ad78]/40 bg-[#fffdf8] text-[#370a06] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-[#370a06]">Send email to {selectedUser?.name}</DialogTitle>
            <DialogDescription className="text-[#7a6350]">Compose and send a message to this customer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label htmlFor="email-to" className="text-[#5c4630]">To</Label>
              <Input id="email-to" value={selectedUser?.email || ""} disabled className="mt-1 border-[#c7ad78]/40 bg-[#f7f2e8] text-[#6b5b4b]" />
            </div>
            <div>
              <Label htmlFor="email-subject" className="text-[#5c4630]">Subject</Label>
              <Input
                id="email-subject"
                placeholder="Enter email subject"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="mt-1 border-[#c7ad78]/50 bg-[#fffdf8] text-[#370a06] focus-visible:ring-[#9b552d]"
              />
            </div>
            <div>
              <Label htmlFor="email-message" className="text-[#5c4630]">Message</Label>
              <Textarea
                id="email-message"
                placeholder="Enter your message"
                value={emailMessage}
                onChange={(e) => setEmailMessage(e.target.value)}
                className="mt-1 min-h-[150px] border-[#c7ad78]/50 bg-[#fffdf8] text-[#370a06] focus-visible:ring-[#9b552d]"
              />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setShowEmailDialog(false)}
              disabled={sendingEmail}
              className="border-[#c7ad78]/60 text-[#370a06] hover:bg-[#f7f2e8]"
            >
              Cancel
            </Button>
            <Button
              onClick={sendEmail}
              disabled={sendingEmail || !emailSubject || !emailMessage}
              className="bg-[#370a06] text-[#fffdf8] hover:bg-[#54170f]"
            >
              {sendingEmail ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send Email
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeactivateDialog} onOpenChange={setShowDeactivateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will deactivate the user account for <strong>{userToDeactivate?.name}</strong>. The user will no
              longer be able to access their account, but their data will be preserved. You can reactivate this user
              later if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deactivatingUser}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deactivateUser}
              disabled={deactivatingUser}
              className="bg-red-600 hover:bg-red-700"
            >
              {deactivatingUser ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deactivating...
                </>
              ) : (
                "Deactivate User"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
