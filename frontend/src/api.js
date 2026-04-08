const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "/api" : "http://localhost:8000");

function formatApiError(data, response) {
  const detail = data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
  }
  if (detail != null && typeof detail === "object") {
    return JSON.stringify(detail);
  }
  if (typeof detail === "string" && detail) {
    return detail;
  }
  return `${response.status} ${response.statusText || "Request failed"}`;
}

export async function fetchUserInfo(userId) {
  const response = await fetch(`${API_BASE_URL}/github/${userId}`);
  if (!response.ok) {
    throw new Error(`Failed to load user info: ${response.status}`);
  }
  return response.json();
}

export async function runUserActions(payload) {
  const response = await fetch(`${API_BASE_URL}/actions/user`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Action request failed: ${response.status}`);
  }
  return response.json();
}

export async function updateOrder(userId, orderId, payload) {
  const response = await fetch(`${API_BASE_URL}/orders/${userId}/${orderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Order update failed: ${response.status}`);
  }
  return response.json();
}

export async function checkoutCart(userId, items) {
  const response = await fetch(`${API_BASE_URL}/orders/${userId}/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items })
  });

  if (!response.ok) {
    throw new Error(`Checkout failed: ${response.status}`);
  }
  return response.json();
}

export async function signupAccount(payload) {
  const response = await fetch(`${API_BASE_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(formatApiError(data, response));
  }
  return data;
}

export async function loginAccount(payload) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(formatApiError(data, response));
  }
  return data;
}

export async function fetchOrdersDb(userId) {
  const response = await fetch(`${API_BASE_URL}/orders-db/${userId}`);
  if (!response.ok) {
    throw new Error(`Failed to load orders: ${response.status}`);
  }
  return response.json();
}
