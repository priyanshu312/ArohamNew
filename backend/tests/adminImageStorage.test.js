// The admin product form sends photos as data URLs; they must end up as files
// in Storage with only the URL saved (admin/server/services/imageStorage.js).
const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");

const load = () => import(path.join(__dirname, "../../admin/server/services/imageStorage.js"));

function fakeClient({ fail } = {}) {
  const uploads = [];
  return {
    uploads,
    storage: {
      from: (bucket) => ({
        upload: async (p, bytes, opts) => {
          uploads.push({ bucket, path: p, size: bytes.length, opts });
          return { error: fail ? { message: "bucket missing" } : null };
        },
        getPublicUrl: (p) => ({ data: { publicUrl: `https://cdn.test/${bucket}/${p}` } }),
      }),
    },
  };
}

const PNG = "data:image/png;base64," + Buffer.from("fake-png-bytes").toString("base64");

test("links are returned unchanged and nothing is uploaded", async () => {
  const { storeImage } = await load();
  const c = fakeClient();
  assert.strictEqual(await storeImage("https://ishavya.com/images/products/a.webp", c), "https://ishavya.com/images/products/a.webp");
  assert.strictEqual(c.uploads.length, 0);
});

test("a data URL is uploaded to product-images and its public URL returned", async () => {
  const { storeImage } = await load();
  const c = fakeClient();
  const url = await storeImage(PNG, c);
  assert.match(url, /^https:\/\/cdn\.test\/product-images\/products\/[0-9a-f]{32}\.png$/);
  assert.strictEqual(c.uploads[0].opts.contentType, "image/png");
  assert.strictEqual(c.uploads[0].size, "fake-png-bytes".length);
});

test("the same photo maps to the same file", async () => {
  const { storeImage } = await load();
  const c = fakeClient();
  assert.strictEqual(await storeImage(PNG, c), await storeImage(PNG, c));
});

test("jpg is normalised to image/jpeg", async () => {
  const { storeImage } = await load();
  const c = fakeClient();
  const url = await storeImage("data:image/jpg;base64," + Buffer.from("x").toString("base64"), c);
  assert.match(url, /\.jpg$/);
  assert.strictEqual(c.uploads[0].opts.contentType, "image/jpeg");
});

test("non-image data URLs and upload failures are refused, never saved as text", async () => {
  const { storeImage } = await load();
  await assert.rejects(storeImage("data:text/html;base64,PGgxPg==", fakeClient()), /Unsupported image/);
  await assert.rejects(storeImage(PNG, fakeClient({ fail: true })), /Couldn't save the image/);
});
