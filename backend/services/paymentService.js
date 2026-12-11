// services/paymentService.js
// "4. PAYMENT" + "5. ORDER CONFIRMATION": verify signature, update statuses, stock
const crypto = require("crypto");
const supabase = require("../config/supabase");
const razorpay = require("../config/razorpay");
const { ShiprocketService } = require("./shiprocket");
const { sendOrderConfirmation } = require("./notify");

function verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  // Say WHICH piece is missing. Lumping the server's own misconfiguration in
  // with a malformed request made a Razorpay auth failure look like a secret
  // that was never set, and sent a debugging session down the wrong path.
  const missing = [];
  if (!secret) missing.push("RAZORPAY_KEY_SECRET (server env)");
  if (!razorpay_order_id) missing.push("razorpay_order_id");
  if (!razorpay_payment_id) missing.push("razorpay_payment_id");
  if (!razorpay_signature) missing.push("razorpay_signature");
  if (missing.length) {
    console.error(`[Payments] Cannot verify payment signature — missing: ${missing.join(", ")}.`);
    return false;
  }
  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expected = crypto
    .createHmac("sha256", String(secret))
    .update(body).digest("hex");
  return expected === razorpay_signature;
}

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || rawBody == null || !signature) {
    console.error("[Payments] Cannot verify webhook signature — missing RAZORPAY_WEBHOOK_SECRET, body, or signature header.");
    return false;
  }
  const expected = crypto
    .createHmac("sha256", String(secret))
    .update(typeof rawBody === "string" ? rawBody : String(rawBody)).digest("hex");
  return expected === signature;
}

// SUCCESS path: payment SUCCESS → order CONFIRMED → reserved stock becomes sold → Shiprocket Integration
async function confirmOrder(orderId, paymentDetails) {
  // 0. Claim the order, exactly once.
  //
  // Two callers land here for the same payment: Razorpay's webhook and the
  // frontend's /payments/verify. The webhook usually wins by a few seconds and
  // the verify call used to run the WHOLE sequence again — sending a second
  // confirmation email and re-running the Shiprocket pipeline. The second AWB
  // request returns nothing because the shipment already has one, so the real
  // AWB was overwritten with null and the order read as unshipped.
  //
  // Stock survived this by luck, not design: commit_stock only does
  // `reserved = greatest(reserved - qty, 0)`, so the second pass was a no-op.
  //
  // A conditional UPDATE is the lock: Postgres lets exactly one of the two
  // callers match a row, whoever gets there first. The loser sees zero rows
  // and returns. Reading the status and then deciding would not be enough —
  // both could read PENDING before either writes.
  const { data: claimed, error: claimErr } = await supabase.from("orders")
    .update({ status: "CONFIRMED" })
    .eq("id", orderId)
    .in("status", ["PENDING", "PAYMENT_FAILED"])
    .select("id");

  if (claimErr) {
    console.error(`[Payments] Could not claim order #${orderId}: ${claimErr.message}`);
    return;
  }
  if (!claimed || claimed.length === 0) {
    console.log(`[Payments] confirmOrder skipped for #${orderId} — already confirmed by the other path (webhook/verify), or no such order.`);
    return;
  }

  // 1. Update payments table
  await supabase.from("payments")
    .update({ status: "SUCCESS", ...paymentDetails, paid_at: new Date().toISOString() })
    .eq("order_id", orderId);

  await fulfilOrder(orderId);
}

// Everything that happens once an order is definitely going ahead, whether it
// was paid online or will be paid on delivery: commit the stock, then (in the
// background) send it to Shiprocket and email the customer.
async function fulfilOrder(orderId) {
  // Fetch full order & items for Shiprocket
  const { data: order, error: orderErr } = await supabase.from("orders").select("*").eq("id", orderId).single();
  const { data: items, error: itemsErr } = await supabase.from("order_items").select("*").eq("order_id", orderId);

  if (orderErr) console.error("[Shiprocket Debug] Error fetching order:", orderErr.message);
  if (itemsErr) console.error("[Shiprocket Debug] Error fetching items:", itemsErr.message);

  // 3. Commit stock
  for (const it of items || []) {
    await supabase.rpc("commit_stock", { p_product_id: it.product_id, p_qty: it.qty });
  }

  // 4. Run Shiprocket fulfillment & confirmation email in the background so
  // /api/payments/verify responds instantly after payment & stock commit.
  void (async () => {
    const isShiprocketEnabled = process.env.SHIPROCKET_ENABLED === "true";
    const hasCredentials = !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);

    const dispatchOrderEmail = (extra = {}) => {
      if (!order) return;
      sendOrderConfirmation({ ...order, ...extra }, items).catch((e) =>
        console.warn("[notify] order confirmation email failed:", e.message)
      );
    };

    if (!isShiprocketEnabled) {
      console.log(`[Shiprocket] Integration DISABLED (SHIPROCKET_ENABLED != "true"). Order #${orderId} confirmed without shipping automation.`);
      dispatchOrderEmail();
      return;
    }

    if (!hasCredentials) {
      console.warn(`[Shiprocket] ENABLED but credentials missing (SHIPROCKET_EMAIL / SHIPROCKET_PASSWORD). Skipping for Order #${orderId}.`);
      dispatchOrderEmail();
      return;
    }

    if (!order || !items) {
      console.error(`[Shiprocket] Order or items data missing for #${orderId}. Confirming without shipping.`);
      dispatchOrderEmail();
      return;
    }

    // 5. Trigger Shiprocket fulfillment pipeline
    console.log(`[Shiprocket] ENABLED. Triggering fulfillment for Order #${orderId}...`);
  try {
    const shiprocket = new ShiprocketService(process.env.SHIPROCKET_EMAIL, process.env.SHIPROCKET_PASSWORD);
    await shiprocket.initialize();

    // orders.address is jsonb and is NOT always an object: the old offline
    // checkout path wrote it as a formatted string ("line1, city, state - pin").
    // Eight rows in production are still like that. Treating a string as an
    // object gives undefined for every field, which used to be invisible.
    const addr = (order.address && typeof order.address === "object" && !Array.isArray(order.address))
      ? order.address
      : {};

    // Normalize address field: checkout may send address_line1 or line1
    const addressLine = addr.address || addr.address_line1 || addr.line1 || "";
    // Normalize pincode: may come as pin or pincode
    const pincode = String(addr.pincode || addr.pin || "").trim();
    // Normalize name
    const customerName = addr.name || addr.full_name || "Customer";

    // Refuse to dispatch an order we cannot actually deliver.
    //
    // These fields used to fall back to "No address provided" / "Unknown" /
    // "000000" / "0000000000". Every one of those passes the Shiprocket
    // validator — "000000" is numeric, "0000000000" is ten digits — so the
    // order was accepted, an AWB was bought and a label was printed for a
    // parcel addressed to nobody. Failing here is strictly better: the order
    // stays CONFIRMED, the customer keeps their money's worth, and someone can
    // fix the address and dispatch it by hand.
    const missing = [];
    if (!addressLine) missing.push("address");
    if (!addr.city) missing.push("city");
    if (!/^\d{6}$/.test(pincode)) missing.push("pincode");
    if (!addr.state) missing.push("state");
    if (String(addr.phone || "").replace(/\D/g, "").length < 10) missing.push("phone");
    if (missing.length) {
      console.error(
        `[Shiprocket] NOT dispatching Order #${orderId} — delivery address is incomplete ` +
        `(missing: ${missing.join(", ")}). The order stays CONFIRMED; fix the address and ship it manually.`
      );
      dispatchOrderEmail();
      return;
    }

    const orderData = {
      order_id: order.id,
      customer_name: customerName,
      address: addressLine,
      city: addr.city,
      pincode,
      state: addr.state,
      phone: addr.phone,
      email: addr.email || "noemail@example.com",
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || "warehouse",
      // COD: the courier collects sub_total (it already includes the COD fee).
      payment_method: order.payment_method === "COD" ? "COD" : "Prepaid",
      sub_total: order.amount / 100, // paise to INR
      items: items.map(i => ({
        name: i.name,
        sku: `SKU-${i.product_id}`,
        units: i.qty,
        selling_price: i.price / 100 // paise to INR
      }))
    };

    const result = await shiprocket.processFulfillment(orderData);
    
    // 6. Update order with shipping details
    if (result.success) {
      console.log(`[Shiprocket] Fulfillment SUCCESS for Order #${orderId}. Shipment: ${result.shipmentId}, AWB: ${result.awbData?.response?.data?.awb_code || "pending"}`);
      if (result.awbData && !result.awbData?.response?.data?.awb_code) {
        console.warn(`[Shiprocket] AWB missing for #${orderId}. Full awbData:`, JSON.stringify(result.awbData));
      }
      const { error: upErr } = await supabase.from("orders").update({
        status: "CONFIRMED",
        shipment_id: result.shipmentId,
        awb_code: result.awbData?.response?.data?.awb_code || null,
        label_url: result.labelUrl || null,
        shiprocket_order_id: result.shiprocketOrderId ? String(result.shiprocketOrderId) : null,
      }).eq("id", orderId);
      // The shipping columns are added by supabase-schema.sql, but that file
      // uses `create table if not exists` — a database created before they were
      // added never got them. PostgREST then rejects the WHOLE update, so the
      // parcel ships while the order sits at PENDING forever. Retry with just
      // the status so the customer's order is at least correct.
      if (upErr) {
        console.error(`[Shiprocket] Could not persist shipping details for #${orderId}: ${upErr.message}. Falling back to status-only update — check that orders has shipment_id / awb_code / label_url.`);
        const { error: statusErr } = await supabase.from("orders").update({ status: "CONFIRMED" }).eq("id", orderId);
        if (statusErr) console.error(`[Shiprocket] Status-only update ALSO failed for #${orderId}: ${statusErr.message}`);
      }
      dispatchOrderEmail({
        estimated_delivery_date:
          result.etd ||
          result.estimated_delivery_date ||
          result.awbData?.response?.data?.etd ||
          null,
        awb_code: result.awbData?.response?.data?.awb_code || result.awb_code || null,
        courier_name: result.awbData?.response?.data?.courier_name || result.courier_name || null,
      });
    } else {
      console.error(`[Shiprocket] Fulfillment FAILED for Order #${orderId}:`, result.error);
      await supabase.from("orders").update({ status: "CONFIRMED" }).eq("id", orderId);
      dispatchOrderEmail();
    }
  } catch (err) {
    console.error(`[Shiprocket] Integration error for Order #${orderId}:`, err.message);
    await supabase.from("orders").update({ status: "CONFIRMED" }).eq("id", orderId);
    dispatchOrderEmail();
  }
  })().catch((err) => {
    console.error(`[Payments] Background fulfillment/email error for Order #${orderId}:`, err.message);
  });
}

// Cash on delivery: there is no payment to wait for, so the order is confirmed
// as soon as it is placed. Same one-time claim as confirmOrder, so a retried
// request can't fulfil it twice. Returns false if it was already claimed.
async function confirmCodOrder(orderId) {
  const { data: claimed, error } = await supabase.from("orders")
    .update({ status: "CONFIRMED" })
    .eq("id", orderId)
    .eq("status", "PENDING")
    .eq("payment_method", "COD")
    .select("id");
  if (error) throw new Error("Could not confirm COD order: " + error.message);
  if (!claimed || claimed.length === 0) return false;
  await supabase.from("payments").update({ status: "COD_PENDING" }).eq("order_id", orderId);
  await fulfilOrder(orderId);
  return true;
}

// Refunds an online payment in full through Razorpay. Razorpay sends the money
// back; its refund.processed webhook (routes/payments.js) marks it REFUNDED.
// Never throws: if Razorpay refuses, the payment stays REFUND_PENDING and the
// refund can be done from the Razorpay dashboard.
async function refundOrder(orderId) {
  const { data: pay } = await supabase.from("payments")
    .select("status, amount, razorpay_payment_id, metadata").eq("order_id", orderId).maybeSingle();
  if (!pay || pay.status !== "REFUND_PENDING" || !pay.razorpay_payment_id) {
    return { refunded: false, reason: "nothing to refund" };
  }
  // Claim it, so two cancels arriving together send one refund, not two.
  const { data: claimed } = await supabase.from("payments")
    .update({ status: "REFUND_REQUESTED" })
    .eq("order_id", orderId).eq("status", "REFUND_PENDING")
    .select("order_id");
  if (!claimed || claimed.length === 0) return { refunded: false, reason: "already being refunded" };
  try {
    const refund = await razorpay.payments.refund(pay.razorpay_payment_id, {
      amount: pay.amount,
      speed: "normal",
      notes: { order_id: String(orderId), reason: "Cancelled by customer before shipping" },
    });
    await supabase.from("payments").update({
      status: "REFUND_INITIATED",
      metadata: { ...(pay.metadata || {}), refund_id: refund && refund.id, refund_requested_at: new Date().toISOString() },
    }).eq("order_id", orderId);
    console.log(`[Payments] Refund ${refund && refund.id} started for order #${orderId}.`);
    return { refunded: true, refundId: refund && refund.id };
  } catch (e) {
    const detail = (e && e.error && (e.error.description || e.error.reason)) || (e && e.message) || String(e);
    await supabase.from("payments").update({ status: "REFUND_PENDING" }).eq("order_id", orderId);
    console.error(`[Payments] Refund FAILED for order #${orderId} (left REFUND_PENDING, refund it in the Razorpay dashboard): ${detail}`);
    return { refunded: false, reason: detail };
  }
}

// FAILURE path: payment FAILED → order PAYMENT_FAILED → release reserved stock
async function failOrder(orderId, reason) {
  // Claim the order exactly once, for the same reason confirmOrder does.
  //
  // The old guard only skipped CONFIRMED/SHIPPED/DELIVERED, so a second call on
  // an order that was ALREADY PAYMENT_FAILED sailed through and released the
  // stock again. That matters more here than it did on the confirm side:
  // release_stock does `stock = stock + p_qty` with no upper clamp, so every
  // repeat invents inventory that does not exist and the shop oversells.
  //
  // Two callers reach this for the same failure — /payments/verify when the
  // signature check fails, and the payment.failed webhook — so the second call
  // is the normal case, not an edge case.
  const { data: claimed, error: claimErr } = await supabase.from("orders")
    .update({ status: "PAYMENT_FAILED" })
    .eq("id", orderId)
    .eq("status", "PENDING")
    .select("id");

  if (claimErr) {
    console.error(`[Payments] Could not claim order #${orderId} for failure: ${claimErr.message}`);
    return;
  }
  if (!claimed || claimed.length === 0) {
    console.warn(`[Payments] failOrder skipped for #${orderId} — not PENDING (already failed, confirmed, cancelled, or absent).`);
    return;
  }

  await supabase.from("payments")
    .update({ status: "FAILED", failure_reason: reason || "Payment failed" })
    .eq("order_id", orderId);

  const { data: items } = await supabase.from("order_items")
    .select("product_id, qty").eq("order_id", orderId);
  for (const it of items || []) {
    const { error } = await supabase.rpc("release_stock", { p_product_id: it.product_id, p_qty: it.qty });
    if (error) console.error(`[Payments] release_stock failed for product ${it.product_id}: ${error.message}`);
  }
}

module.exports = { verifyPaymentSignature, verifyWebhookSignature, confirmOrder, confirmCodOrder, fulfilOrder, refundOrder, failOrder };
