import { ApiError, getUserFriendlyErrorMessage } from "@/lib/errors"

export async function openReservationReceipt(reservationId: number | string): Promise<void> {
  const preview = window.open("about:blank", "_blank")
  if (!preview) throw new Error("Allow pop-ups to view the payment receipt.")

  try {
    const token = localStorage.getItem("auth_token")
    if (!token) throw new Error("Sign in again to view the payment receipt.")

    const response = await fetch(`/api/reservations/${reservationId}/receipt`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null)
      const message =
        body && typeof body === "object" && "message" in body && typeof body.message === "string"
          ? body.message
          : `Request failed (${response.status})`
      throw new ApiError(message, response.status)
    }

    const objectUrl = URL.createObjectURL(await response.blob())
    preview.location.replace(objectUrl)
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  } catch (error) {
    preview.close()
    throw new Error(getUserFriendlyErrorMessage(error, "Unable to open the payment receipt. Please try again."))
  }
}
