import { useMemo, useState } from "react";
import { checkoutCart } from "../api";

const PRODUCTS = [
  { id: "PRD-501", name: "Wireless Mouse", category: "Electronics", price: 29.99 },
  { id: "PRD-777", name: "Laptop Stand", category: "Accessories", price: 49.5 },
  { id: "PRD-321", name: "USB-C Hub", category: "Electronics", price: 39.0 },
  { id: "PRD-902", name: "Mechanical Keyboard", category: "Electronics", price: 89.0 }
];

function ProductsSection({ userId, onCheckout }) {
  const isSignedIn = Boolean(userId.trim());
  const [quantities, setQuantities] = useState({});
  const [cart, setCart] = useState([]);
  const [cartInputs, setCartInputs] = useState({});
  const [cartErrors, setCartErrors] = useState({});
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  const setQuantity = (productId, nextValue) => {
    setQuantities((previous) => ({ ...previous, [productId]: nextValue }));
  };

  const addToCart = (product) => {
    const rawQty = Number(quantities[product.id] ?? 1);
    const quantity = Number.isFinite(rawQty) && rawQty > 0 ? Math.floor(rawQty) : 1;

    setCart((previous) => {
      const existing = previous.find((item) => item.id === product.id);
      if (existing) {
        const updated = previous.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
        const nextItem = updated.find((item) => item.id === product.id);
        setCartInputs((previousInputs) => ({
          ...previousInputs,
          [product.id]: String(nextItem?.quantity ?? quantity)
        }));
        return updated;
      }
      setCartInputs((previousInputs) => ({ ...previousInputs, [product.id]: String(quantity) }));
      return [...previous, { ...product, quantity }];
    });
    setCartErrors((previous) => {
      const next = { ...previous };
      delete next[product.id];
      return next;
    });
  };

  const validateQuantity = (value) => {
    if (String(value).trim() === "") return "Quantity is required.";
    const quantity = Number(value);
    if (!Number.isInteger(quantity)) return "Quantity must be a whole number.";
    if (quantity <= 0) return "Quantity must be greater than 0.";
    return "";
  };

  const updateCartQuantity = (productId, nextQuantity) => {
    setCartInputs((previous) => ({ ...previous, [productId]: nextQuantity }));
    const error = validateQuantity(nextQuantity);
    if (error) {
      setCartErrors((previous) => ({ ...previous, [productId]: error }));
      return;
    }
    setCartErrors((previous) => {
      const next = { ...previous };
      delete next[productId];
      return next;
    });
    const quantity = Number(nextQuantity);
    setCart((previous) =>
      previous.map((item) => (item.id === productId ? { ...item, quantity: Math.floor(quantity) } : item))
    );
  };

  const removeFromCart = (productId) => {
    setCart((previous) => previous.filter((item) => item.id !== productId));
    setCartInputs((previous) => {
      const next = { ...previous };
      delete next[productId];
      return next;
    });
    setCartErrors((previous) => {
      const next = { ...previous };
      delete next[productId];
      return next;
    });
  };

  const clearCart = () => {
    setCart([]);
    setCartInputs({});
    setCartErrors({});
    setCheckoutMessage("");
    setCheckoutError("");
  };

  const validateCartBeforeCheckout = () => {
    const nextErrors = {};
    cart.forEach((item) => {
      const inputValue = cartInputs[item.id] ?? String(item.quantity);
      const error = validateQuantity(inputValue);
      if (error) nextErrors[item.id] = error;
    });
    setCartErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const checkout = async () => {
    if (!isSignedIn) {
      setCheckoutError("Enter user id before checkout.");
      return;
    }
    if (cart.length === 0) {
      setCheckoutError("Add products to cart before checkout.");
      return;
    }
    if (!validateCartBeforeCheckout()) {
      setCheckoutError("Fix invalid cart quantities before checkout.");
      return;
    }

    setCheckoutLoading(true);
    setCheckoutError("");
    setCheckoutMessage("");
    try {
      if (onCheckout) {
        await onCheckout(cart);
      } else {
        await checkoutCart(userId.trim(), cart);
      }
      setCheckoutMessage("Order placed successfully.");
      setCart([]);
    } catch (error) {
      setCheckoutError(error.message);
    } finally {
      setCheckoutLoading(false);
    }
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.08;
    return { subtotal, tax, total: subtotal + tax };
  }, [cart]);

  return (
    <>
      <div className="card">
        <h2>Products</h2>
        <div className="products-grid">
          {PRODUCTS.map((product) => (
            <div className="product-card" key={product.id}>
              <p><strong>{product.name}</strong></p>
              <p>{product.category}</p>
              <p>${product.price.toFixed(2)}</p>
              <div className="product-actions">
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantities[product.id] ?? 1}
                  onChange={(event) => setQuantity(product.id, event.target.value)}
                />
                <button onClick={() => addToCart(product)}>Add to Cart</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Cart</h2>
        {cart.length === 0 ? (
          <p>Your cart is empty.</p>
        ) : (
          <>
            <div className="cart-list">
              {cart.map((item) => (
                <div key={item.id} className="cart-row">
                  <div>
                    <p><strong>{item.name}</strong></p>
                    <p>${item.price.toFixed(2)} each</p>
                  </div>
                  <div className="cart-actions">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={cartInputs[item.id] ?? item.quantity}
                      onChange={(event) => updateCartQuantity(item.id, event.target.value)}
                    />
                    <button className="danger-button" onClick={() => removeFromCart(item.id)}>
                      Remove
                    </button>
                  </div>
                  <p className="line-total">${(item.price * item.quantity).toFixed(2)}</p>
                  {cartErrors[item.id] ? <p className="error cart-inline-error">{cartErrors[item.id]}</p> : null}
                </div>
              ))}
            </div>
            <hr />
            <p><strong>Subtotal:</strong> ${totals.subtotal.toFixed(2)}</p>
            <p><strong>Tax (8%):</strong> ${totals.tax.toFixed(2)}</p>
            <p><strong>Total:</strong> ${totals.total.toFixed(2)}</p>
            <div className="cart-footer-actions">
              <button className="secondary-button" onClick={clearCart} disabled={checkoutLoading}>
                Clear Cart
              </button>
              <button onClick={checkout} disabled={checkoutLoading || !isSignedIn}>
                {checkoutLoading ? "Processing..." : "Checkout"}
              </button>
            </div>
          </>
        )}
        {!isSignedIn ? <p className="muted">Sign in to enable checkout.</p> : null}
        {checkoutMessage ? <p className="success">{checkoutMessage}</p> : null}
        {checkoutError ? <p className="error">{checkoutError}</p> : null}
      </div>
    </>
  );
}

export default ProductsSection;
