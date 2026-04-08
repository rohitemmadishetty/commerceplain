import { useState } from "react";
import { checkoutCart, fetchOrdersDb, loginAccount, signupAccount, updateOrder } from "./api";
import UserInfoCard from "./components/UserInfoCard";
import ProductsSection from "./components/ProductsSection";

function App() {
  const [userId, setUserId] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("signin");
  const [authForm, setAuthForm] = useState({ username: "", email: "", password: "" });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [orderUpdateError, setOrderUpdateError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  const onAuthFieldChange = (field, value) => {
    setAuthForm((previous) => ({ ...previous, [field]: value }));
  };

  const authenticate = async () => {
    setAuthLoading(true);
    setAuthError("");
    setAuthNotice("");
    try {
      const username = authForm.username.trim();
      const password = authForm.password;
      if (!username || !password) {
        throw new Error("Username and password are required.");
      }

      if (authMode === "signup") {
        const email = authForm.email.trim();
        if (!email) {
          throw new Error("Email is required for account creation.");
        }
        await signupAccount({ username, email, password });
        setAuthNotice("Account created successfully. Signed in now.");
      }

      const loginData = await loginAccount({ username, password });
      const ordersData = await fetchOrdersDb(username);
      setUserId(username);
      setUser({
        id: loginData.account?.id,
        name: loginData.account?.username ?? username,
        email: loginData.account?.email ?? "-",
        orders: ordersData.orders ?? []
      });
      setIsAuthenticated(true);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const signOut = () => {
    setIsAuthenticated(false);
    setUser(null);
    setUserId("");
    setAuthError("");
    setAuthNotice("");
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

  if (!isAuthenticated) {
    return (
      <main className="page auth-page">
        <h1>CommercePlain Storefront</h1>
        <div className="card auth-card">
          <h2>{authMode === "signin" ? "Sign In" : "Create Account"}</h2>
          <div className="auth-grid">
            <input
              value={authForm.username}
              onChange={(event) => onAuthFieldChange("username", event.target.value)}
              placeholder="Username"
            />
            {authMode === "signup" ? (
              <input
                value={authForm.email}
                onChange={(event) => onAuthFieldChange("email", event.target.value)}
                placeholder="Email"
              />
            ) : null}
            <input
              type="password"
              value={authForm.password}
              onChange={(event) => onAuthFieldChange("password", event.target.value)}
              placeholder="Password"
            />
            <button onClick={authenticate} disabled={authLoading}>
              {authLoading ? "Please wait..." : authMode === "signin" ? "Sign In" : "Create Account & Sign In"}
            </button>
            <button
              className="secondary-button"
              onClick={() => setAuthMode(authMode === "signin" ? "signup" : "signin")}
              disabled={authLoading}
            >
              {authMode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
            </button>
          </div>
          {authNotice ? <p className="success">{authNotice}</p> : null}
          {authError ? <p className="error">{authError}</p> : null}
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>CommercePlain Storefront</h1>

      <div className="card customer-card">
        <h2>Customer Account</h2>
        <div className="customer-summary">
          <p><strong>Signed in as:</strong> {user?.name ?? userId}</p>
          <p><strong>Customer ID:</strong> {user?.id ?? "-"}</p>
          <p><strong>Email:</strong> {user?.email ?? "-"}</p>
          <p><strong>Total Orders:</strong> {Array.isArray(user?.orders) ? user.orders.length : 0}</p>
        </div>
        <button className="secondary-button" onClick={signOut}>Sign Out</button>
      </div>

      <UserInfoCard
        user={user}
        loading={false}
        error={orderUpdateError || checkoutError}
        onUpdateOrder={handleOrderUpdate}
      />

      <ProductsSection userId={userId} onCheckout={handleCheckout} />
    </main>
  );
}

export default App;
