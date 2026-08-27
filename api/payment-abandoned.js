const TICKET_PRICES = {
  regular: 5000,
  vip: 20000,
  table: 50000,
  gold: 500000,
  premium: 1000000,
};

const TICKET_NAMES = {
  regular: "Regular",
  vip: "VIP",
  table: "Seat on a Table",
  gold: "Gold Table",
  premium: "Platinum Table",
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[char];
  });
}

function normalizeOrder(order) {
  if (!Array.isArray(order) || order.length === 0) {
    throw new Error("Invalid order");
  }

  return order.map(function (item) {
    if (!item || typeof item.id !== "string") {
      throw new Error("Invalid ticket item");
    }

    const price = TICKET_PRICES[item.id];
    const name = TICKET_NAMES[item.id];
    const qty = Number(item.qty);

    if (!price || !name) {
      throw new Error("Invalid ticket type");
    }

    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      throw new Error("Invalid ticket quantity");
    }

    return { id: item.id, name, price, qty };
  });
}

function orderRows(order) {
  return order.map(function (item) {
    const subtotal = item.price * item.qty;
    return (
      '<tr>' +
      '<td style="padding:10px 12px;border-bottom:1px solid #EAE2D2;">' +
      escapeHtml(item.name) +
      '</td>' +
      '<td style="padding:10px 12px;border-bottom:1px solid #EAE2D2;text-align:center;">' +
      item.qty +
      '</td>' +
      '<td style="padding:10px 12px;border-bottom:1px solid #EAE2D2;text-align:right;">₦' +
      subtotal.toLocaleString("en-NG") +
      '</td>' +
      '</tr>'
    );
  }).join("");
}

function customerHtml(buyer, order, total, reference) {
  return (
    '<div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;background:#fffdf8;color:#2A241C;">' +
    '<div style="background:#171310;padding:30px 24px;text-align:center;border-bottom:4px solid #D4A017;">' +
    '<h1 style="margin:0;color:#fff;font-size:28px;">MC SURFACE</h1>' +
    '<p style="margin:6px 0 0;color:#D4A017;font-weight:700;letter-spacing:1px;">COMEDY JUNCTION</p>' +
    '</div>' +
    '<div style="padding:30px 24px;">' +
    '<h2 style="margin:0 0 14px;font-size:24px;">Hey ' + escapeHtml(buyer.name) + ' 👋</h2>' +
    '<p style="font-size:16px;line-height:1.7;color:#4A4038;">We noticed you started your ticket purchase for <strong>MC Surface Comedy Junction</strong>, but the Paystack payment was cancelled before it was completed.</p>' +
    '<p style="font-size:16px;line-height:1.7;color:#4A4038;">No worries at all. Your selected tickets are shown below. If you still plan to join us, you can return to <strong>mcsurface.com</strong> and complete your purchase whenever you’re ready.</p>' +
    '<div style="background:#fff8f0;border:2px solid #D4A017;border-radius:10px;padding:18px;margin:22px 0;">' +
    '<p style="margin:0 0 8px;font-size:12px;color:#8C7A5C;letter-spacing:1px;">YOUR SELECTION</p>' +
    '<table style="width:100%;border-collapse:collapse;">' +
    '<thead><tr style="background:#171310;color:#fff;"><th style="padding:9px;text-align:left;">Package</th><th style="padding:9px;">Qty</th><th style="padding:9px;text-align:right;">Subtotal</th></tr></thead>' +
    '<tbody>' + orderRows(order) + '</tbody>' +
    '</table>' +
    '<p style="text-align:right;font-size:18px;font-weight:700;margin:14px 0 0;">Total: ₦' + total.toLocaleString("en-NG") + '</p>' +
    '</div>' +
    '<p style="font-size:13px;color:#8C7A5C;">Reference: ' + escapeHtml(reference) + '</p>' +
    '<div style="text-align:center;margin:28px 0;">' +
    '<a href="https://mcsurface.com" style="display:inline-block;background:#D4A017;color:#171310;text-decoration:none;font-weight:800;padding:15px 28px;border-radius:6px;letter-spacing:.5px;">RETURN TO MC SURFACE</a>' +
    '</div>' +
    '<div style="background:#171310;border-radius:10px;padding:18px 20px;margin-top:24px;color:#fff;">' +
    '<p style="margin:0 0 8px;font-size:15px;font-weight:800;color:#D4A017;">Having trouble completing your payment?</p>' +
    '<p style="margin:0;font-size:14px;line-height:1.8;color:#E9E0D4;">Please contact MC Surface Concept Entertainment and we will be happy to help.' +
    '<br>📞 08038543138' +
    '<br>📞 08055824432' +
    '<br>✉️ lordsurface001@gmail.com</p>' +
    '</div>' +
    '<p style="font-size:15px;line-height:1.7;color:#4A4038;">We’d love to have you with us. ❤️</p>' +
    '<p style="font-size:14px;color:#8C7A5C;">MC Surface Comedy Junction<br>Surface Concept Entertainment</p>' +
    '</div>' +
    '</div>'
  );
}

function organizationHtml(buyer, order, total, reference) {
  return (
    '<div style="font-family:Arial,sans-serif;max-width:650px;margin:0 auto;color:#2A241C;">' +
    '<div style="background:#171310;padding:24px;text-align:center;border-bottom:4px solid #D4A017;">' +
    '<h1 style="margin:0;color:#fff;font-size:24px;">Payment Cancelled</h1>' +
    '<p style="margin:6px 0 0;color:#D4A017;">MC Surface Comedy Junction</p>' +
    '</div>' +
    '<div style="padding:24px;">' +
    '<p style="font-size:16px;"><strong>A customer started a ticket purchase but cancelled the Paystack payment.</strong></p>' +
    '<div style="background:#fff8f0;border:1px solid #E4D8BC;border-radius:8px;padding:16px;margin:18px 0;">' +
    '<p><strong>Name:</strong> ' + escapeHtml(buyer.name) + '</p>' +
    '<p><strong>Email:</strong> ' + escapeHtml(buyer.email) + '</p>' +
    '<p><strong>Phone:</strong> ' + escapeHtml(buyer.phone || "Not provided") + '</p>' +
    '<p><strong>Reference:</strong> ' + escapeHtml(reference) + '</p>' +
    '<p><strong>Total:</strong> ₦' + total.toLocaleString("en-NG") + '</p>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;">' +
    '<thead><tr style="background:#171310;color:#fff;"><th style="padding:10px;text-align:left;">Package</th><th style="padding:10px;">Qty</th><th style="padding:10px;text-align:right;">Subtotal</th></tr></thead>' +
    '<tbody>' + orderRows(order) + '</tbody>' +
    '</table>' +
    '<p style="margin-top:22px;color:#6B5F4E;">Status: <strong>Payment cancelled / not completed</strong></p>' +
    '<div style="background:#171310;color:#fff;border-radius:8px;padding:14px 16px;margin-top:18px;">' +
    '<p style="margin:0;color:#D4A017;font-weight:800;">Follow-up contact</p>' +
    '<p style="margin:6px 0 0;font-size:14px;line-height:1.7;">08038543138 &nbsp;|&nbsp; 08055824432 &nbsp;|&nbsp; lordsurface001@gmail.com</p>' +
    '</div>' +
    '</div>' +
    '</div>'
  );
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body || {};
  const buyer = body.buyer;
  const reference = body.reference;

  if (
    !buyer ||
    typeof buyer.name !== "string" ||
    typeof buyer.email !== "string" ||
    !buyer.name.trim() ||
    !buyer.email.trim() ||
    !reference
  ) {
    return res.status(400).json({ error: "Missing buyer or reference" });
  }

  let order;
  try {
    order = normalizeOrder(body.order);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  const total = order.reduce(function (sum, item) {
    return sum + item.price * item.qty;
  }, 0);

  // A customer can cancel the checkout while a payment is completing in the
  // background. Verify the reference first so we never send an abandonment
  // message for a transaction that actually succeeded.
  const paystackKey = process.env.PAYSTACK_SECRET_KEY;
  if (paystackKey) {
    try {
      const verifyRes = await fetch(
        "https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference),
        {
          method: "GET",
          headers: {
            Authorization: "Bearer " + paystackKey,
            "Content-Type": "application/json",
          },
        }
      );

      const verifyData = await verifyRes.json().catch(function () { return {}; });

      if (verifyRes.ok && verifyData.status && verifyData.data) {
        if (verifyData.data.status === "success") {
          return res.status(200).json({ ok: true, sent: false, reason: "payment_already_successful" });
        }
      }
    } catch (error) {
      console.error("Abandoned-payment verification check failed:", error);
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error("RESEND_API_KEY is not configured");
    return res.status(500).json({ error: "Email service not configured" });
  }

  const FROM = "tickets@mcsurface.com";
  const ORG = "Lordsurface001@gmail.com";
  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + resendKey,
  };

  try {
    const customerResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers,
      body: JSON.stringify({
        from: FROM,
        to: buyer.email.trim(),
        subject: "🎟️ Your MC Surface Comedy Junction ticket selection is waiting",
        html: customerHtml(buyer, order, total, reference),
      }),
    });

    if (!customerResponse.ok) {
      const text = await customerResponse.text();
      console.error("Resend abandoned-payment customer email failed:", text);
      return res.status(500).json({ error: "Could not send customer follow-up email" });
    }

    const orgResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers,
      body: JSON.stringify({
        from: FROM,
        to: ORG,
        subject: "⚠️ Payment Cancelled — " + buyer.name.trim() + " — ₦" + total.toLocaleString("en-NG"),
        html: organizationHtml(buyer, order, total, reference),
      }),
    });

    if (!orgResponse.ok) {
      const text = await orgResponse.text();
      console.error("Resend abandoned-payment organization email failed:", text);
      return res.status(500).json({ error: "Customer follow-up sent, but organization notification failed" });
    }

    return res.status(200).json({ ok: true, sent: true });
  } catch (error) {
    console.error("Abandoned-payment email error:", error);
    return res.status(500).json({ error: "Could not send abandoned-payment emails" });
  }
}
