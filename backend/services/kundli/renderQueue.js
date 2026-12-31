// One PDF render at a time. Each render starts its own headless Chrome; on the
// 512 MB Render instance two at once can run out of memory and restart the
// whole backend (shop, checkout and chat with it). Later requests wait in line,
// and past `maxWaiting` they're turned away with KUNDLI_BUSY (the route answers
// 503 + Retry-After).
function createRenderQueue({ maxWaiting = 3 } = {}) {
  let running = false;
  const waiting = [];

  async function run(task) {
    if (running) {
      if (waiting.length >= maxWaiting) {
        throw Object.assign(new Error("Too many reports are being made right now"), { code: "KUNDLI_BUSY" });
      }
      await new Promise((resolve) => waiting.push(resolve));
    }
    running = true;
    try {
      return await task();
    } finally {
      // Hand the slot straight to the next in line, or free it.
      const next = waiting.shift();
      if (next) next();
      else running = false;
    }
  }

  return { run, stats: () => ({ running, waiting: waiting.length }) };
}

module.exports = { createRenderQueue };
