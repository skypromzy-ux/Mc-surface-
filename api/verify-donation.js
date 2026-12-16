// Server-side only (Vercel function). Confirms a Surface Concept Foundation
// donation with Paystack, then emails a thank-you to the donor and a
// notification to the organisation through Resend.
//
// Uses the same environment variables as /api/verify-and-send:
//   PAYSTACK_SECRET_KEY, RESEND_API_KEY

const FROM = "Surface Concept Foundation <tickets@mcsurface.com>";
const ORG = "Lordsurface001@gmail.com";
const EMAIL_RE = /^\S+@\S+\.\S+$/;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]));
}

function money(value) {
  return `₦${Number(value).toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function donorEmailHtml({ name, amount, reference }) {
  const safeName = escapeHtml(name);
  const greeting = name === "Anonymous" ? "Hello," : `Hi ${safeName},`;
  return `
  <div style="margin:0;padding:28px 10px;background:#11100F;font-family:Arial,sans-serif;color:#171310;">
    <div style="max-width:620px;margin:0 auto;background:#F7F1E5;border-radius:24px;overflow:hidden;border:2px solid #C99A18;">
      <div style="background:#151C1A;padding:34px 28px;text-align:center;border-bottom:5px solid #D4A017;">
        <div style="font-size:12px;letter-spacing:4px;color:#D8C79B;font-weight:700;">SURFACE CONCEPT</div>
        <div style="font-size:32px;line-height:1.1;font-weight:900;color:#E4B11A;margin-top:10px;">FOUNDATION</div>
        <div style="font-size:13px;letter-spacing:2px;color:#D8C79B;margin-top:12px;">RESTORING HOPE. INSPIRING DREAMS. TRANSFORMING LIVES.</div>
      </div>
      <div style="padding:30px 28px 18px;">
        <div style="font-size:26px;font-weight:900;color:#171310;">${greeting} thank you! ❤️</div>
        <p style="font-size:16px;line-height:1.7;color:#4B4238;margin:16px 0 0;">
          We have received your donation to the <strong>Surface Concept Foundation</strong>.
          Your generosity will help restore hope and bring smiles to children in need.
        </p>
        <div style="background:#171310;color:#fff;border-radius:18px;padding:20px;margin:24px 0;">
          <div style="font-size:11px;letter-spacing:3px;color:#D8C79B;">AMOUNT DONATED</div>
          <div style="font-size:32px;font-weight:900;color:#E4B11A;margin-top:6px;">${money(amount)}</div>
          <div style="font-size:11px;letter-spacing:3px;color:#D8C79B;margin-top:18px;">REFERENCE</div>
          <div style="font-size:15px;font-weight:700;color:#fff;word-break:break-all;margin-top:6px;">${escapeHtml(reference)}</div>
        </div>
        <p style="font-size:14px;line-height:1.7;color:#6C604D;margin:0 0 8px;">
          Please keep this email as your record of the donation. If you have any questions, call
          <strong>08038543138</strong> or reply to <strong>lordsurface001@gmail.com</strong>.
        </p>
        <p style="font-size:16px;line-height:1.7;color:#4B4238;margin:18px 0 10px;">With gratitude,<br><strong>Surface Concept Foundation</strong></p>
      </div>
      <div style="background:#151C1A;padding:20px;text-align:center;">
        <div style="font-size:12px;color:#D8C79B;">Surface Concept Entertainment &bull; mcsurface.com</div>
      </div>
    </div>
  </div>`;
}

function orgEmailHtml({ name, email, amount, reference, paidAt, channel }) {
  const row = (label, value) =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #EAE2D2;color:#8C7A5C;width:140px;">${label}</td><td style="padding:8px 12px;border-bottom:1px solid #EAE2D2;font-weight:700;">${escapeHtml(value)}</td></tr>`;
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#2A241C;">
    <div style="background:#171310;padding:24px;text-align:center;border-bottom:4px solid #D4A017;">
      <h1 style="margin:0;color:#fff;font-size:24px;">New Foundation Donation</h1>
      <p style="margin:6px 0 0;color:#D4A017;">Surface Concept Foundation</p>
    </div>
    <div style="padding:24px;">
      <p style="font-size:30px;font-weight:900;color:#B9850D;margin:0 0 16px;">${money(amount)}</p>
      <table style="width:100%;border-collapse:collapse;">
        ${row("Donor", name)}
        ${row("Email", email)}
        ${row("Reference", reference)}
        ${row("Paid at", paidAt || "—")}
        ${row("Channel", channel || "—")}
      </table>
      <p style="margin-top:20px;font-size:13px;color:#6B5F4E;">Verified with Paystack. A thank-you email was sent to the donor.</p>
    </div>
  </div>`;
}

async function sendEmail(resendKey, idempotencyKey, payload) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendKey}`,
      // Refreshing or retrying within 24h can never double-send.
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Resend ${response.status}: ${await response.text().catch(() => "")}`);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { reference, name, email, amount } = req.body || {};

  if (typeof reference !== "string" || !reference.startsWith("DON-") || reference.length > 100) {
    return res.status(400).json({ error: "Invalid donation reference" });
  }
  if (typeof email !== "string" || email.length > 254 || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ error: "Invalid email address" });
  }
  const requestedAmount = Number(amount);
  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0 || requestedAmount > 100000000) {
    return res.status(400).json({ error: "Invalid donation amount" });
  }
  const donorName = typeof name === "string" && name.trim() ? name.trim().slice(0, 100) : "Anonymous";
  const donorEmail = email.trim();

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) return res.status(500).json({ error: "Payment verification is not configured" });

  // 1. Confirm the payment really happened, for the right amount.
  let paidAmount;
  let paidAt = "";
  let channel = "";
  try {
    const verifyRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
    });
    const verifyData = await verifyRes.json().catch(() => ({}));
    if (!verifyRes.ok || !verifyData.status || !verifyData.data) {
      return res.status(400).json({ error: "Donation payment not verified" });
    }

    const transaction = verifyData.data;
    if (transaction.status !== "success") return res.status(400).json({ error: "Donation payment was not successful" });
    if (transaction.currency !== "NGN") return res.status(400).json({ error: "Invalid payment currency" });
    if (transaction.reference && transaction.reference !== reference) {
      return res.status(400).json({ error: "Reference mismatch" });
    }
    if (Number(transaction.amount) !== Math.round(requestedAmount * 100)) {
      console.error("Donation amount mismatch", { reference, paystackAmount: transaction.amount, requested: requestedAmount });
      return res.status(400).json({ error: "Amount mismatch" });
    }
    if (transaction.customer?.email && transaction.customer.email.toLowerCase() !== donorEmail.toLowerCase()) {
      return res.status(400).json({ error: "Payment email does not match donor email" });
    }

    paidAmount = Number(transaction.amount) / 100;
    paidAt = transaction.paid_at || "";
    channel = transaction.channel || "";
  } catch (error) {
    console.error("Paystack donation verification error:", error);
    return res.status(500).json({ error: "Verification failed" });
  }

  // 2. The money is confirmed. Emails are best-effort: a mail problem must
  // never tell a donor "confirmation failed" after their payment succeeded.
  const emailed = { donor: false, organization: false };
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error("RESEND_API_KEY is not configured; donation verified but no emails sent", { reference });
  } else {
    const [donorResult, orgResult] = await Promise.allSettled([
      sendEmail(resendKey, `donation-donor-${reference}`, {
        from: FROM,
        to: donorEmail,
        subject: "Thank you for your donation — Surface Concept Foundation",
        html: donorEmailHtml({ name: donorName, amount: paidAmount, reference }),
      }),
      sendEmail(resendKey, `donation-org-${reference}`, {
        from: FROM,
        to: ORG,
        subject: `New donation — ${money(paidAmount)} — ${donorName}`,
        html: orgEmailHtml({ name: donorName, email: donorEmail, amount: paidAmount, reference, paidAt, channel }),
      }),
    ]);
    emailed.donor = donorResult.status === "fulfilled";
    emailed.organization = orgResult.status === "fulfilled";
    if (donorResult.status === "rejected") console.error("Donation donor email failed:", reference, donorResult.reason);
    if (orgResult.status === "rejected") console.error("Donation organisation email failed:", reference, orgResult.reason);
  }

  return res.status(200).json({ ok: true, reference, amount: paidAmount, emailed });
}
