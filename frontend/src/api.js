const API_BASE_URL = "http://localhost:8000";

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
