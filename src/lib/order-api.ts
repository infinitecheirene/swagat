const configuredApiUrl =
  process.env.LARAVEL_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000";

export const ORDER_API_BASE_URL = `${configuredApiUrl
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "")}/api`;

export function getOrderApiUrl(path: string): string {
  return `${ORDER_API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

type OrderApiError = {
  status: number;
  message: string;
};

export async function resolveOrderId(
  identifier: string,
  authorization: string,
): Promise<{ id: string } | { error: OrderApiError }> {
  if (/^\d+$/.test(identifier)) return { id: identifier };

  const search = new URLSearchParams({
    search: identifier,
    per_page: "100",
  });
  const response = await fetch(getOrderApiUrl(`orders?${search}`), {
    headers: {
      Authorization: authorization,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    return {
      error: {
        status: response.status,
        message:
          data && typeof data === "object" && "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "Unable to find the requested order.",
      },
    };
  }

  if (
    !data ||
    typeof data !== "object" ||
    !("data" in data) ||
    !Array.isArray(data.data)
  ) {
    return {
      error: {
        status: 502,
        message: "The order service returned an invalid response.",
      },
    };
  }

  const order = data.data.find(
    (item): item is { id: number | string; order_number: string } =>
      Boolean(item) &&
      typeof item === "object" &&
      "id" in item &&
      (typeof item.id === "number" || typeof item.id === "string") &&
      "order_number" in item &&
      item.order_number === identifier,
  );

  return order
    ? { id: String(order.id) }
    : {
        error: {
          status: 404,
          message: "Order not found.",
        },
      };
}

export function getOrderErrorMessage(data: unknown, fallback: string): string {
  return data &&
    typeof data === "object" &&
    "message" in data &&
    typeof data.message === "string"
    ? data.message
    : fallback;
}
