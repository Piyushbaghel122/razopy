import { useMemo, useState } from "react";
import "./App.css";
import {
  createPaymentOrder,
  getPaymentKey,
  loadRazorpayScript,
  verifyPayment,
} from "./services/paymentService";

export default function App() {
  const [form, setForm] = useState({
    amount: "",
    customerName: "",
    customerEmail: "",
  });
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [isPaying, setIsPaying] = useState(false);

  const amountValue = Number(form.amount);
  const canPay = useMemo(() => amountValue > 0 && !isPaying, [amountValue, isPaying]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handlePayment() {
    setStatus({ type: "idle", message: "" });

    if (!canPay) {
      setStatus({ type: "error", message: "Enter a valid amount first." });
      return;
    }

    setIsPaying(true);

    try {
      const isLoaded = await loadRazorpayScript();

      if (!isLoaded) {
        throw new Error("Razorpay checkout could not be loaded.");
      }

      const [{ key }, { order }] = await Promise.all([
        getPaymentKey(),
        createPaymentOrder({
          amount: amountValue,
          customerName: form.customerName,
          customerEmail: form.customerEmail,
        }),
      ]);

      const checkout = new window.Razorpay({
        key,
        amount: order.amount,
        currency: order.currency,
        name: "Piyush Payment App",
        description: "Secure Razorpay payment",
        order_id: order.id,
        prefill: {
          name: form.customerName,
          email: form.customerEmail,
        },
        handler: async (response) => {
          try {
            const verification = await verifyPayment(response);

            setStatus({
              type: "success",
              message: verification.message || "Payment successful.",
            });
          } catch (error) {
            setStatus({ type: "error", message: error.message });
          } finally {
            setIsPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
            setStatus({ type: "idle", message: "Payment cancelled." });
          },
        },
        theme: {
          color: "#0f766e",
        },
      });

      checkout.open();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
      setIsPaying(false);
    }
  }

  return (
    <main className="payment-shell">
      <section className="payment-panel" aria-labelledby="payment-title">
        <div className="payment-copy">
          <p className="eyebrow">Razorpay checkout</p>
          <h1 id="payment-title">Create a secure payment</h1>
          <p>
            Enter customer details and amount, then create an order through the
            backend before opening Razorpay checkout.
          </p>
        </div>

        <div className="payment-form">
          <label>
            Amount in INR
            <input
              min="1"
              name="amount"
              onChange={updateField}
              placeholder="500"
              step="1"
              type="number"
              value={form.amount}
            />
          </label>

          <label>
            Customer name
            <input
              name="customerName"
              onChange={updateField}
              placeholder="Piyush Baghel"
              type="text"
              value={form.customerName}
            />
          </label>

          <label>
            Customer email
            <input
              name="customerEmail"
              onChange={updateField}
              placeholder="customer@example.com"
              type="email"
              value={form.customerEmail}
            />
          </label>

          <button disabled={!canPay} onClick={handlePayment} type="button">
            {isPaying ? "Opening checkout..." : "Pay now"}
          </button>

          {status.message ? (
            <p className={`payment-status ${status.type}`} role="status">
              {status.message}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
