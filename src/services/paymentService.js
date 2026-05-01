const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Payment request failed");
  }

  return data;
}

export function getPaymentKey() {
  return requestJson("/api/payments/key");
}

export function createPaymentOrder(paymentData) {
  return requestJson("/api/payments/orders", {
    method: "POST",
    body: JSON.stringify(paymentData),
  });
}

export function verifyPayment(paymentResponse) {
  return requestJson("/api/payments/verify", {
    method: "POST",
    body: JSON.stringify(paymentResponse),
  });
}
