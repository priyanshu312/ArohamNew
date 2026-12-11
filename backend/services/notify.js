// Transactional email — zero-dependency, provider-key-gated. Powers both the
// login OTP and order-confirmation mail. Without a key every call is a silent
// no-op, so those flows are never blocked by email config.
//
// Provider (first key present wins):
//   ZEPTOMAIL_API_KEY   -> Zoho ZeptoMail HTTPS API (port 443 — works on Render free tier)
//   BREVO_API_KEY       -> Brevo HTTPS API (port 443 — works on Render free tier)
//   RESEND_API_KEY      -> Resend HTTPS API (port 443 — works on Render free tier)
//   SENDGRID_API_KEY    -> SendGrid HTTPS API (port 443 — works on Render free tier)
//   SMTP_HOST/USER/PASS -> Direct SMTP over TLS/STARTTLS (local / paid Render)
// Plus ORDER_EMAIL_FROM, e.g.  "Ishavya <no-reply@ishavya.com>"  (or just the
// address). The sender must be a verified sender/domain in that provider.
const net = require("net");
const tls = require("tls");
const supabase = require("../config/supabase");

const ZEPTOMAIL_ENDPOINT = process.env.ZEPTOMAIL_ENDPOINT || "https://cpaas.zoho.in/v1.1/email";
const SENDGRID_ENDPOINT = "https://api.sendgrid.com/v3/mail/send";
const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const RESEND_ENDPOINT = "https://api.resend.com/emails";

function inr(paise) {
  return "₹" + (Number(paise || 0) / 100).toLocaleString("en-IN");
}

// "Ishavya <no-reply@ishavya.com>" -> { name: "Ishavya", email: "no-reply@ishavya.com" }
function parseFrom(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/^\s*(.*?)\s*<\s*([^>]+?)\s*>\s*$/);
  if (m) return { name: (m[1] || "").replace(/^"|"$/g, "").trim() || "Ishavya", email: m[2] };
  return { name: "Ishavya", email: s };
}

function sendSmtpEmail({ host, port, user, pass, from, to, subject, html, text }) {
  return new Promise((resolve, reject) => {
    const numPort = Number(port) || 465;
    const useStartTls = numPort === 587;
    let socket = useStartTls
      ? net.connect({ host, port: numPort })
      : tls.connect({ host, port: numPort, servername: host });

    socket.setTimeout(15000, () => {
      socket.destroy();
      reject(new Error("SMTP connection timed out"));
    });

    let buf = "";
    const waiters = [];
    const readReply = () =>
      new Promise((res, rej) => {
        waiters.push({ res, rej });
      });

    const attachListeners = (sock) => {
      sock.on("data", (chunk) => {
        buf += chunk.toString("utf8");
        while (waiters.length) {
          const lines = buf.split("\r\n");
          let endIdx = -1;
          for (let i = 0; i < lines.length - 1; i++) {
            if (/^\d{3} /.test(lines[i])) {
              endIdx = i;
              break;
            }
          }
          if (endIdx === -1) break;
          const reply = lines.slice(0, endIdx + 1).join("\n");
          buf = lines.slice(endIdx + 1).join("\r\n");
          const code = Number(reply.slice(0, 3));
          waiters.shift().res({ code, reply });
        }
      });

      sock.on("error", (err) => {
        while (waiters.length) waiters.shift().rej(err);
        reject(err);
      });
    };

    attachListeners(socket);

    const cmd = async (line, expectCode) => {
      if (line !== null) socket.write(line + "\r\n");
      const { code, reply } = await readReply();
      if (expectCode && code !== expectCode) {
        throw new Error(`SMTP ${code}: ${reply}`);
      }
      return { code, reply };
    };

    (async () => {
      await cmd(null, 220);
      await cmd(`EHLO ${host}`, 250);
      if (useStartTls) {
        await cmd("STARTTLS", 220);
        socket = await new Promise((res, rej) => {
          const tlsSock = tls.connect({ socket, servername: host }, () => res(tlsSock));
          tlsSock.on("error", rej);
        });
        socket.setTimeout(15000, () => {
          socket.destroy();
          reject(new Error("SMTP connection timed out"));
        });
        attachListeners(socket);
        await cmd(`EHLO ${host}`, 250);
      }
      await cmd("AUTH LOGIN", 334);
      await cmd(Buffer.from(user).toString("base64"), 334);
      await cmd(Buffer.from(pass).toString("base64"), 235);
      await cmd(`MAIL FROM:<${from.email}>`, 250);
      await cmd(`RCPT TO:<${to}>`, 250);
      await cmd("DATA", 354);

      const boundary = `----=_Ishavya_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const headers = [
        `From: "${from.name.replace(/"/g, "")}" <${from.email}>`,
        `To: <${to}>`,
        `Subject: =?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`,
        "MIME-Version: 1.0",
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        'Content-Type: text/plain; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        Buffer.from(text || "", "utf8").toString("base64"),
        `--${boundary}`,
        'Content-Type: text/html; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        Buffer.from(html || "", "utf8").toString("base64"),
        `--${boundary}--`,
        ".",
      ].join("\r\n");

      await cmd(headers, 250);
      await cmd("QUIT").catch(() => {});
      socket.end();
      resolve({ ok: true });
    })().catch((err) => {
      socket.destroy();
      reject(err);
    });
  });
}

async function sendEmail({ to, subject, html, text }) {
  const zeptoKey = process.env.ZEPTOMAIL_API_KEY;
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT || "465";
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const sendgridKey = process.env.SENDGRID_API_KEY;
  const brevoKey = process.env.BREVO_API_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM || (smtpUser ? `Ishavya <${smtpUser}>` : "");
  const provider = zeptoKey
    ? "zeptomail"
    : sendgridKey
    ? "sendgrid"
    : brevoKey
    ? "brevo"
    : resendKey
    ? "resend"
    : (smtpHost && smtpUser && smtpPass)
    ? "smtp"
    : null;

  if (!provider || !from) {
    console.log(`[notify] email skipped (no SMTP/API key or ORDER_EMAIL_FROM) — would have sent "${subject}" to ${to}`);
    return { skipped: true };
  }
  if (!to) {
    console.warn("[notify] no recipient email — skipping:", subject);
    return { skipped: true };
  }

  const sender = parseFrom(from);
  if (provider === "smtp") {
    try {
      await sendSmtpEmail({
        host: smtpHost,
        port: smtpPort,
        user: smtpUser,
        pass: smtpPass,
        from: { name: sender.name, email: smtpUser },
        to,
        subject,
        html,
        text,
      });
      return { ok: true };
    } catch (err) {
      console.error("[notify] smtp send error:", err.message);
      return { ok: false };
    }
  }
  const req =
    provider === "zeptomail"
      ? {
          url: ZEPTOMAIL_ENDPOINT,
          headers: {
            Authorization: zeptoKey.startsWith("Zoho-enczapikey ") ? zeptoKey : `Zoho-enczapikey ${zeptoKey}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: {
            from: { address: sender.email, name: sender.name },
            to: [{ email_address: { address: to } }],
            subject,
            htmlbody: html,
            ...(text ? { textbody: text } : {}),
          },
        }
      : provider === "sendgrid"
      ? {
          url: SENDGRID_ENDPOINT,
          headers: { Authorization: `Bearer ${sendgridKey}`, "Content-Type": "application/json" },
          body: {
            personalizations: [{ to: [{ email: to }] }],
            from: { email: sender.email, name: sender.name },
            subject,
            content: [
              ...(text ? [{ type: "text/plain", value: text }] : []),
              { type: "text/html", value: html },
            ],
          },
        }
      : provider === "brevo"
      ? {
          url: BREVO_ENDPOINT,
          headers: { "api-key": brevoKey, "Content-Type": "application/json", accept: "application/json" },
          body: { sender, to: [{ email: to }], subject, htmlContent: html, ...(text ? { textContent: text } : {}) },
        }
      : {
          url: RESEND_ENDPOINT,
          headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: { from: `${sender.name} <${sender.email}>`, to, subject, html, ...(text ? { text } : {}) },
        };

  try {
    const res = await fetch(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(req.body) });
    if (!res.ok) {
      console.error(`[notify] ${provider} send failed ${res.status}:`, (await res.text()).slice(0, 300));
      return { ok: false };
    }
    return { ok: true };
  } catch (err) {
    console.error(`[notify] ${provider} send error:`, err.message);
    return { ok: false };
  }
}

// Called after an order is CONFIRMED. Fire-and-forget from the caller.
async function sendOrderConfirmation(order, items) {
  const addr = order?.address || order?.shipping_address || {};
  let to = addr?.email || order?.customer_email || order?.email || null;
  if (!to && order?.user_id) {
    try {
      const { data: u } = await supabase.from("users").select("email").eq("id", order.user_id).maybeSingle();
      if (u?.email) to = u.email;
    } catch {}
  }
  const name = addr?.name || order?.customer_name || "Devotee";
  const orderRef = order?.order_number || String(order?.id || "").slice(0, 8);
  const totalAmount = order?.amount ?? order?.total_amount ?? 0;
  // COD orders tell the customer what to hand the courier; amount is in paise.
  const paymentMethod = order?.payment_method === "COD"
    ? `Cash on delivery: please pay ${inr(order.amount)} to the courier`
    : "Paid online";
  const deliveryDate = order?.estimated_delivery_date || order?.etd || order?.delivery_date || null;
  const orderDate = order?.created_at
    ? new Date(order.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    : new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  const addressParts = [
    addr?.name,
    addr?.phone ? `Phone: ${addr.phone}` : null,
    addr?.address || addr?.line1 || addr?.street,
    addr?.landmark,
    [addr?.city, addr?.state, addr?.pincode || addr?.postal_code].filter(Boolean).join(", "),
    addr?.country,
  ].filter(Boolean);
  const addressText = addressParts.length ? addressParts.join("\n") : "Not provided";
  const addressHtml = addressParts.length ? addressParts.join("<br/>") : "Not provided";

  const rows = (items || [])
    .map((it) => {
      const qty = it.qty ?? it.quantity ?? 1;
      const lineTotal = (Number(it.price) || 0) * qty;
      return (
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #F2E8DF">${it.name || "Sacred item"}</td>` +
        `<td style="padding:8px 12px;text-align:center;border-bottom:1px solid #F2E8DF">${qty}</td>` +
        `<td style="padding:8px 12px;text-align:right;border-bottom:1px solid #F2E8DF">${inr(lineTotal)}</td></tr>`
      );
    })
    .join("");
  const textLines = (items || [])
    .map((it) => {
      const qty = it.qty ?? it.quantity ?? 1;
      return `- ${it.name || "Sacred item"} x${qty}: ${inr((Number(it.price) || 0) * qty)}`;
    })
    .join("\n");

  const text =
    `Namaste ${name},\n\n` +
    `Your Ishavya order #${orderRef} is confirmed.\n` +
    `Date: ${orderDate} IST\n` +
    `Payment Method: ${paymentMethod}\n` +
    (deliveryDate ? `Estimated Delivery: ${deliveryDate}\n` : "") +
    `\nItems:\n${textLines}\n\n` +
    `Total: ${inr(totalAmount)}\n\n` +
    `Shipping Address:\n${addressText}\n\n` +
    `We'll email you again when it ships.\nIshavya`;

  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:auto;color:#241619;background:#FFFDF9;border:1px solid #E8DBD2;border-radius:16px;padding:24px">
      <h2 style="color:#5B1F24;margin-top:0">Order Confirmed \u{1FA94}</h2>
      <p>Namaste <b>${name}</b>, your sacred order <b>#${orderRef}</b> is confirmed.</p>

      <div style="background:#FAF6F0;border:1px solid #E8DBD2;border-radius:12px;padding:12px 16px;margin:16px 0;font-family:system-ui,sans-serif;font-size:13px;line-height:1.6">
        <div><b>Order ID:</b> #${orderRef}</div>
        <div><b>Date:</b> ${orderDate} IST</div>
        <div><b>Payment Method:</b> ${paymentMethod}</div>
        ${deliveryDate ? `<div><b>Estimated Delivery:</b> ${deliveryDate}</div>` : ""}
        <div><b>Status:</b> CONFIRMED</div>
      </div>

      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-family:system-ui,sans-serif;font-size:14px">
        <thead><tr style="border-bottom:2px solid #E8DBD2;background:#FAF6F0">
          <th style="padding:8px 12px;text-align:left">Item</th>
          <th style="padding:8px 12px">Qty</th>
          <th style="padding:8px 12px;text-align:right">Amount</th>
        </tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr style="border-top:2px solid #E8DBD2;font-weight:700">
          <td style="padding:10px 12px" colspan="2">Total</td>
          <td style="padding:10px 12px;text-align:right;color:#5B1F24">${inr(totalAmount)}</td>
        </tr></tfoot>
      </table>

      <div style="background:#FAF6F0;border:1px solid #E8DBD2;border-radius:12px;padding:12px 16px;margin:16px 0;font-family:system-ui,sans-serif;font-size:13px;line-height:1.6">
        <div style="font-weight:700;color:#5B1F24;margin-bottom:4px">Shipping Address</div>
        <div>${addressHtml}</div>
      </div>

      <p style="font-size:13px;color:#6E5A57;margin-bottom:0">We'll email you again when it ships. \u{1F549}️ Ishavya</p>
    </div>`;
  return sendEmail({ to, subject: `Ishavya order #${orderRef} confirmed`, html, text });
}

module.exports = { sendEmail, sendOrderConfirmation };
