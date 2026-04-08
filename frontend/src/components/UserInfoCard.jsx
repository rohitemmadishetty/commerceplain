import { useEffect, useMemo, useState } from "react";

function UserInfoCard({ user, loading, error, onUpdateOrder }) {
  const orders = Array.isArray(user?.orders) ? user.orders : [];
  const initialDrafts = useMemo(() => {
    const drafts = {};
    orders.forEach((order) => {
      drafts[order.order_id] = {
        status: order.status ?? "",
        unit_price: String(order.pricing?.unit_price ?? 0),
        quantity: String(order.pricing?.quantity ?? 1),
        tax: String(order.pricing?.tax ?? 0)
      };
    });
    return drafts;
  }, [orders]);
  const [drafts, setDrafts] = useState(initialDrafts);
  const [savingOrderId, setSavingOrderId] = useState("");
  const [inlineErrors, setInlineErrors] = useState({});

  useEffect(() => {
    setDrafts(initialDrafts);
    setInlineErrors({});
  }, [initialDrafts]);

  const getStatusClass = (status) => {
    const normalized = String(status ?? "").toUpperCase();
    if (normalized === "DELIVERED") return "status-badge status-delivered";
    if (normalized === "SHIPPED") return "status-badge status-shipped";
    if (normalized === "PROCESSING") return "status-badge status-processing";
    if (normalized === "CANCELLED") return "status-badge status-cancelled";
    return "status-badge status-default";
  };
  const onDraftChange = (orderId, field, value) => {
    setDrafts((previous) => ({
      ...previous,
      [orderId]: {
        ...previous[orderId],
        [field]: value
      }
    }));
    setInlineErrors((previous) => {
      const next = { ...previous };
      delete next[String(orderId)];
      return next;
    });
  };

  const validateDraft = (draft) => {
    const allowedStatuses = ["DELIVERED", "SHIPPED", "PROCESSING", "CANCELLED"];
    const status = String(draft.status ?? "").trim().toUpperCase();
    const unitPrice = Number(draft.unit_price);
    const quantity = Number(draft.quantity);
    const tax = Number(draft.tax);

    if (!status) return "Status is required.";
    if (!allowedStatuses.includes(status)) {
      return "Status must be one of: DELIVERED, SHIPPED, PROCESSING, CANCELLED.";
    }
    if (!Number.isFinite(unitPrice)) return "Unit price must be a valid number.";
    if (unitPrice < 0) return "Unit price cannot be negative.";
    if (!Number.isFinite(quantity)) return "Quantity must be a valid number.";
    if (quantity <= 0) return "Quantity must be greater than 0.";
    if (!Number.isFinite(tax)) return "Tax must be a valid number.";
    if (tax < 0) return "Tax cannot be negative.";
    return "";
  };

  const submitOrderUpdate = async (orderId) => {
    const draft = drafts[orderId];
    if (!draft) return;
    const validationError = validateDraft(draft);
    if (validationError) {
      setInlineErrors((previous) => ({
        ...previous,
        [String(orderId)]: validationError
      }));
      return;
    }

    setInlineErrors((previous) => {
      const next = { ...previous };
      delete next[String(orderId)];
      return next;
    });
    setSavingOrderId(String(orderId));
    try {
      await onUpdateOrder(orderId, {
        status: String(draft.status).trim().toUpperCase(),
        unit_price: Number(draft.unit_price),
        quantity: Number(draft.quantity),
        tax: Number(draft.tax)
      });
    } catch (updateError) {
      setInlineErrors((previous) => ({
        ...previous,
        [String(orderId)]: updateError.message
      }));
    } finally {
      setSavingOrderId("");
    }
  };

  if (loading) return <div className="card">Loading user info...</div>;
  if (error) return <div className="card error">{error}</div>;
  if (!user) return <div className="card">No user loaded yet.</div>;

  return (
    <div className="card">
      <h2>User Info</h2>
      <p><strong>ID:</strong> {user.id ?? "-"}</p>
      <p><strong>Name:</strong> {user.name ?? "-"}</p>
      <p><strong>Following:</strong> {user.following ?? "-"}</p>

      <h3>Orders</h3>
      {orders.length === 0 ? (
        <p>No orders found for this user.</p>
      ) : (
        <div className="orders">
          {orders.map((order) => {
            const unitPrice = Number(order.pricing?.unit_price ?? 0);
            const quantity = Number(order.pricing?.quantity ?? 1);
            const tax = Number(order.pricing?.tax ?? 0);
            const total = unitPrice * quantity + tax;

            return (
              <div className="order-card" key={order.order_id}>
                <p><strong>Order ID:</strong> {order.order_id ?? "-"}</p>
                <p>
                  <strong>Status:</strong>{" "}
                  <span className={getStatusClass(order.status)}>
                    {order.status ?? "-"}
                  </span>
                </p>
                <p><strong>Product ID:</strong> {order.product?.product_id ?? "-"}</p>
                <p><strong>Product Name:</strong> {order.product?.name ?? "-"}</p>
                <p><strong>Category:</strong> {order.product?.category ?? "-"}</p>
                <p><strong>Unit Price:</strong> ${unitPrice.toFixed(2)}</p>
                <p><strong>Quantity:</strong> {quantity}</p>
                <p><strong>Tax:</strong> ${tax.toFixed(2)}</p>
                <p><strong>Total:</strong> ${total.toFixed(2)}</p>

                <div className="order-edit-grid">
                  <label>
                    Status
                    <input
                      value={drafts[order.order_id]?.status ?? ""}
                      onChange={(event) =>
                        onDraftChange(order.order_id, "status", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    Unit Price
                    <input
                      type="number"
                      step="0.01"
                      value={drafts[order.order_id]?.unit_price ?? ""}
                      onChange={(event) =>
                        onDraftChange(order.order_id, "unit_price", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    Quantity
                    <input
                      type="number"
                      step="0.01"
                      value={drafts[order.order_id]?.quantity ?? ""}
                      onChange={(event) =>
                        onDraftChange(order.order_id, "quantity", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    Tax
                    <input
                      type="number"
                      step="0.01"
                      value={drafts[order.order_id]?.tax ?? ""}
                      onChange={(event) =>
                        onDraftChange(order.order_id, "tax", event.target.value)
                      }
                    />
                  </label>
                </div>
                <button
                  className="secondary-button"
                  disabled={savingOrderId === String(order.order_id)}
                  onClick={() => submitOrderUpdate(order.order_id)}
                >
                  {savingOrderId === String(order.order_id) ? "Updating..." : "Update Order"}
                </button>
                {inlineErrors[String(order.order_id)] ? (
                  <p className="error">{inlineErrors[String(order.order_id)]}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default UserInfoCard;
