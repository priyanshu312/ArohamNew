// services/wsHub.js — Lightweight zero-dependency RFC 6455 WebSocket hub
// for real-time consultation requests, status updates, typing, and messages.
const crypto = require("crypto");
const { authenticateToken } = require("../middleware/auth");

const WS_MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

// Map<userId, Set<socket>>
const clientsByUser = new Map();

function encodeFrame(text) {
  const payload = Buffer.from(text, "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81; // FIN + text frame
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function encodePong(payload = Buffer.alloc(0)) {
  const len = Math.min(payload.length, 125);
  const header = Buffer.alloc(2);
  header[0] = 0x8a; // FIN + pong
  header[1] = len;
  return Buffer.concat([header, payload.subarray(0, len)]);
}

function decodeFrames(buffer) {
  const messages = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const firstByte = buffer[offset];
    const secondByte = buffer[offset + 1];
    const opcode = firstByte & 0x0f;
    const masked = (secondByte & 0x80) !== 0;
    let payloadLen = secondByte & 0x7f;
    let cursor = offset + 2;

    if (payloadLen === 126) {
      if (cursor + 2 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(cursor);
      cursor += 2;
    } else if (payloadLen === 127) {
      if (cursor + 8 > buffer.length) break;
      payloadLen = Number(buffer.readBigUInt64BE(cursor));
      cursor += 8;
    }

    const maskLen = masked ? 4 : 0;
    if (cursor + maskLen + payloadLen > buffer.length) break;

    let payload = buffer.subarray(cursor + maskLen, cursor + maskLen + payloadLen);
    if (masked) {
      const mask = buffer.subarray(cursor, cursor + 4);
      const unmasked = Buffer.alloc(payloadLen);
      for (let i = 0; i < payloadLen; i++) {
        unmasked[i] = payload[i] ^ mask[i % 4];
      }
      payload = unmasked;
    }

    messages.push({ opcode, payload });
    offset = cursor + maskLen + payloadLen;
  }

  return { messages, remaining: buffer.subarray(offset) };
}

function addClient(userId, socket) {
  const key = String(userId);
  if (!clientsByUser.has(key)) clientsByUser.set(key, new Set());
  clientsByUser.get(key).add(socket);
}

function removeClient(userId, socket) {
  const key = String(userId);
  const set = clientsByUser.get(key);
  if (!set) return;
  set.delete(socket);
  if (set.size === 0) clientsByUser.delete(key);
}

function sendToUser(userId, type, data) {
  if (!userId) return;
  const set = clientsByUser.get(String(userId));
  if (!set || set.size === 0) return;
  const frame = encodeFrame(JSON.stringify({ type, data }));
  for (const sock of set) {
    if (!sock.destroyed && sock.writable) {
      try {
        sock.write(frame);
      } catch {}
    }
  }
}

function initWebSocketServer(httpServer) {
  httpServer.on("upgrade", async (req, socket) => {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      if (url.pathname !== "/ws") {
        socket.destroy();
        return;
      }

      const key = req.headers["sec-websocket-key"];
      if (!key) {
        socket.destroy();
        return;
      }

      const token = url.searchParams.get("token") || "";
      const user = await authenticateToken(token);
      if (!user?.id) {
        socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }

      const acceptKey = crypto
        .createHash("sha1")
        .update(key + WS_MAGIC)
        .digest("base64");

      socket.write(
        [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${acceptKey}`,
          "\r\n",
        ].join("\r\n")
      );

      socket.setNoDelay(true);
      socket.setTimeout(0);
      socket.setKeepAlive(true, 30000);
      addClient(user.id, socket);

      const pingInterval = setInterval(() => {
        if (!socket.destroyed && socket.writable) {
          try {
            socket.write(Buffer.from([0x89, 0x00])); // WebSocket ping
          } catch {}
        }
      }, 30000);

      let rxBuffer = Buffer.alloc(0);

      socket.on("data", (chunk) => {
        rxBuffer = Buffer.concat([rxBuffer, chunk]);
        const { messages, remaining } = decodeFrames(rxBuffer);
        rxBuffer = remaining;

        for (const msg of messages) {
          if (msg.opcode === 0x8) {
            socket.end();
            return;
          }
          if (msg.opcode === 0x9) {
            socket.write(encodePong(msg.payload));
            continue;
          }
          if (msg.opcode === 0x1) {
            try {
              const parsed = JSON.parse(msg.payload.toString("utf8"));
              if (parsed?.type === "typing" && parsed?.targetUserId) {
                sendToUser(parsed.targetUserId, "chat:typing", {
                  sessionId: parsed.sessionId,
                  senderId: user.id,
                });
              }
            } catch {}
          }
        }
      });

      const cleanup = () => {
        clearInterval(pingInterval);
        removeClient(user.id, socket);
      };
      socket.on("close", cleanup);
      socket.on("error", cleanup);

      // Welcome ack
      sendToUser(user.id, "ws:connected", { userId: user.id });
    } catch {
      socket.destroy();
    }
  });
}

module.exports = { initWebSocketServer, sendToUser };
