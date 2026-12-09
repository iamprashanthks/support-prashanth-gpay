// api/webhook-razorpay.js
const crypto = require("crypto");
const { getSupabaseAdmin } = require("./_lib/clients");

async function getRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const rawBody = await getRawBody(req);
    const signature = req.headers["x-razorpay-signature"];
    const eventId = req.headers["x-razorpay-event-id"];

    if (!signature || !process.env.RAZORPAY_WEBHOOK_SECRET) {
      return res.status(400).json({ error: "Missing webhook signature or secret." });
    }

    // 1. Verify HMAC-SHA256 webhook signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(String(signature), "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const isValid =
      sigBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(sigBuf, expectedBuf);

    if (!isValid) {
      return res.status(401).json({ error: "Invalid webhook signature." });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    const eventType = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;
    const refundEntity = payload.payload?.refund?.entity;
    const orderId = paymentEntity?.order_id || payload.payload?.order?.entity?.id || null;
    const paymentId = paymentEntity?.id || refundEntity?.payment_id || null;

    const supabase = getSupabaseAdmin();

    // 2. Idempotency check (prevent duplicate webhook processing)
    const uniqueEventKey = eventId || `${eventType}:${paymentId}:${orderId}`;
    const { data: alreadyProcessed } = await supabase
      .from("payment_webhook_events")
      .select("id")
      .eq("event_id", uniqueEventKey)
      .maybeSingle();

    if (alreadyProcessed) {
      return res.status(200).json({ status: "duplicate_ignored" });
    }

    const { error: logErr } = await supabase.from("payment_webhook_events").insert({
      gateway: "razorpay",
      event_id: uniqueEventKey,
      event_type: eventType,
      gateway_order_id: orderId
    });

    if (logErr) {
      throw new Error("Failed to log webhook event.");
    }

    // 3. Process confirmed payment lifecycle transitions
    if (eventType === "payment.captured" || eventType === "order.paid") {
      if (!orderId) {
        return res.status(200).json({ status: "ignored_no_order" });
      }
      await supabase
        .from("contributions")
        .update({
          gateway_payment_id: paymentId,
          payment_status: "verified",
          verified_at: new Date().toISOString()
        })
        .eq("gateway_order_id", orderId)
        .neq("payment_status", "refunded");
    } else if (eventType === "payment.failed") {
      if (!orderId) {
        return res.status(200).json({ status: "ignored_no_order" });
      }
      await supabase
        .from("contributions")
        .update({
          gateway_payment_id: paymentId,
          payment_status: "failed",
          failure_reason: paymentEntity?.error_description || "Payment failed"
        })
        .eq("gateway_order_id", orderId)
        .in("payment_status", ["created", "pending"]);
    } else if (eventType === "refund.processed" || eventType === "payment.refunded") {
      if (orderId) {
        await supabase
          .from("contributions")
          .update({ payment_status: "refunded" })
          .eq("gateway_order_id", orderId);
      } else if (paymentId) {
        await supabase
          .from("contributions")
          .update({ payment_status: "refunded" })
          .eq("gateway_payment_id", paymentId);
      } else {
        return res.status(200).json({ status: "ignored_no_reference" });
      }
    }

    return res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("webhook-razorpay error:", err.message);
    return res.status(500).json({ error: "Webhook processing error" });
  }
}

// Disable Vercel's default body parser so we can verify the exact raw webhook payload
handler.config = {
  api: {
    bodyParser: false
  }
};

module.exports = handler;
