// api/create-order.js
const crypto = require("crypto");
const { getRazorpayClient, getSupabaseAdmin, getUsdToInrRate } = require("./_lib/clients");

const LIMITS = {
  INR: { min: 10, max: 100000 },
  USD: { min: 1, max: 1000 }
};

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { amount, currency, supporterName, supporterMessage } = req.body || {};

    if (!currency || !LIMITS[currency]) {
      return res.status(400).json({ error: "Unsupported currency. Choose INR or USD." });
    }

    if (currency === "USD" && process.env.ENABLE_USD_PAYMENTS !== "true") {
      return res.status(403).json({
        error: "USD international card payments are awaiting gateway activation. Please use INR."
      });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: "Invalid contribution amount." });
    }

    // Normalize to 2 decimal places so DB amount and subunit amount always match
    const numericAmount = Math.round(parsedAmount * 100) / 100;
    const { min, max } = LIMITS[currency];
    if (numericAmount < min || numericAmount > max) {
      return res.status(400).json({
        error: `Amount must be between ${min} and ${max} ${currency}.`
      });
    }

    const cleanName = typeof supporterName === "string" && supporterName.trim()
      ? supporterName.trim().slice(0, 60)
      : "Anonymous Supporter";

    const cleanMessage = typeof supporterMessage === "string" && supporterMessage.trim()
      ? supporterMessage.trim().slice(0, 280)
      : null;

    // Exchange rate snapshot at creation time
    const exchangeRate = currency === "USD" ? await getUsdToInrRate() : 1.0;
    const normalizedInr = Number((numericAmount * exchangeRate).toFixed(2));
    const amountSubunits = Math.round(numericAmount * 100); // Paise or Cents

    const razorpay = getRazorpayClient();
    const supabase = getSupabaseAdmin();

    const receiptId = `sup_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;

    const order = await razorpay.orders.create({
      amount: amountSubunits,
      currency,
      receipt: receiptId,
      notes: {
        payment_category: "voluntary_contribution",
        note: "Support Prashanth KS",
        supporter_display_name: cleanName,
        supporter_message: cleanMessage || ""
      }
    });

    // Upsert supporter record only for named supporters; anonymous stays ungrouped
    let supporterId = null;
    if (cleanName !== "Anonymous Supporter") {
      const supporterKey = `name:${cleanName.toLowerCase()}`;
      const { data: supporterRow, error: supErr } = await supabase
        .from("supporters")
        .upsert(
          { supporter_key: supporterKey, display_name: cleanName, updated_at: new Date().toISOString() },
          { onConflict: "supporter_key" }
        )
        .select("id")
        .single();

      if (!supErr && supporterRow) {
        supporterId = supporterRow.id;
      }
    }

    const { error: insertErr } = await supabase.from("contributions").insert({
      supporter_id: supporterId,
      supporter_display_name: cleanName,
      supporter_message: cleanMessage,
      amount: numericAmount,
      currency,
      normalized_amount_inr: normalizedInr,
      exchange_rate: exchangeRate,
      gateway: "razorpay",
      gateway_order_id: order.id,
      payment_status: "created"
    });

    if (insertErr) {
      throw new Error("Failed to record order in database.");
    }

    return res.status(200).json({
      orderId: order.id,
      amountSubunits,
      currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error("create-order error:", err.message);
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
};
