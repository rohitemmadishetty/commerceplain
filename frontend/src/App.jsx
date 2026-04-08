import { useState } from "react";
import { checkoutCart, fetchUserInfo, updateOrder } from "./api";
import UserInfoCard from "./components/UserInfoCard";
import ProductsSection from "./components/ProductsSection";

const DEFAULT_USER = "rohitemmadishetty";

function App() {
  const [userId, setUserId] = useState(DEFAULT_USER);
  const [user, setUser] = useState(null);
  const [userError, setUserError] = useState("");
  const [userLoading, setUserLoading] = useState(false);
  const [orderUpdateError, setOrderUpdateError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  const loadUser = async () => {
    setUserLoading(true);
    setUserError("");
    try {
      const data = await fetchUserInfo(userId.trim());
      setUser(data);
    } catch (error) {
      setUserError(error.message);
      setUser(null);
    } finally {
      setUserLoading(false);
    }
  };

  const handleOrderUpdate = async (orderId, payload) => {
    const activeUserId = userId.trim();
    if (!activeUserId) {
      throw new Error("User id is required before updating an order.");
    }

    setOrderUpdateError("");
    try {
      const result = await updateOrder(activeUserId, orderId, payload);
      const updatedOrder = result.order;

      setUser((previous) => {
        if (!previous || !Array.isArray(previous.orders)) return previous;
        return {
          ...previous,
          orders: previous.orders.map((order) =>
            String(order.order_id) === String(orderId) ? updatedOrder : order
          )
        };
      });
    } catch (error) {
      setOrderUpdateError(error.message);
      throw error;
    }
  };

  const handleCheckout = async (items) => {
    const activeUserId = userId.trim();
    if (!activeUserId) {
      throw new Error("User id is required before checkout.");
    }

    setCheckoutError("");
    try {
      const result = await checkoutCart(activeUserId, items);
      const createdOrders = result.created_orders ?? [];
      setUser((previous) => {
        if (!previous) return previous;
        const previousOrders = Array.isArray(previous.orders) ? previous.orders : [];
        return { ...previous, orders: [...previousOrders, ...createdOrders] };
      });
      return result;
    } catch (error) {
      setCheckoutError(error.message);
      throw error;
    }
  };

  return (
    <main className="page">
      <h1>CommercePlain Storefront</h1>

      <div className="card customer-card">
        <h2>Customer Account</h2>
        <div className="row customer-auth-row">
          <input
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            placeholder="Enter customer id"
          />
          <button onClick={loadUser} disabled={userLoading}>
            {userLoading ? "Signing in..." : "Sign In"}
          </button>
        </div>
        {user ? (
          <div className="customer-summary">
            <p><strong>Signed in as:</strong> {user.name ?? userId}</p>
            <p><strong>Customer ID:</strong> {user.id ?? "-"}</p>
            <p><strong>Total Orders:</strong> {Array.isArray(user.orders) ? user.orders.length : 0}</p>
          </div>
        ) : (
          <p className="muted">Sign in to view account details and checkout products.</p>
        )}
      </div>

      <UserInfoCard
        user={user}
        loading={userLoading}
        error={userError || orderUpdateError || checkoutError}
        onUpdateOrder={handleOrderUpdate}
      />

      <ProductsSection userId={userId} onCheckout={handleCheckout} />
    </main>
  );
}

export default App;
