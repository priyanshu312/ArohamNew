const test = require("node:test");
const assert = require("node:assert");
const ShiprocketService = require("../services/shiprocket/ShiprocketService");

function fakeService() {
  const svc = Object.create(ShiprocketService.prototype);
  svc.calls = [];
  svc.createAdhocOrder = async () => { svc.calls.push("create"); svc.lastOrderId = 555; return 777; };
  svc.assignCourierAndAWB = async () => { svc.calls.push("awb"); return { response: { data: { awb_code: "A1" } } }; };
  svc.generateLabel = async () => { svc.calls.push("label"); return "https://label"; };
  return svc;
}

test("by default only creates the Shiprocket order (no courier booked)", async () => {
  delete process.env.SHIPROCKET_AUTO_SHIP;
  const svc = fakeService();
  const r = await svc.processFulfillment({ order_id: "x" });
  assert.deepStrictEqual(svc.calls, ["create"]);
  assert.strictEqual(r.success, true);
  assert.strictEqual(r.shipmentId, 777);
  assert.strictEqual(r.shiprocketOrderId, 555);
  assert.strictEqual(r.awbData, null);
});

test("SHIPROCKET_AUTO_SHIP=true books the courier and label", async () => {
  process.env.SHIPROCKET_AUTO_SHIP = "true";
  const svc = fakeService();
  const r = await svc.processFulfillment({ order_id: "x" });
  delete process.env.SHIPROCKET_AUTO_SHIP;
  assert.deepStrictEqual(svc.calls, ["create", "awb", "label"]);
  assert.strictEqual(r.labelUrl, "https://label");
});
