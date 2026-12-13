import assert from "node:assert/strict";
import { test } from "node:test";
import { searchByImage } from "../src/services/search.service.ts";

const dogPhoto = () => new File(["fixture"], "dogs.png", { type: "image/png" });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const match = {
  id: "d64ea2ed-517b-4b91-8edb-c1a83cf0b216",
  location: "Plaza",
  imageUrl: "/api/v1/reports/d64ea2ed-517b-4b91-8edb-c1a83cf0b216/image",
  similarity: 0.83,
};

test("first search without bbox returns the dogs to choose from", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => json({
    requiresSelection: true,
    matches: [],
    detections: [
      { detectionIndex: 0, bbox: [1, 2, 30, 40] },
      { detectionIndex: 1, bbox: [50, 2, 90, 40] },
    ],
  }));
  const result = await searchByImage(dogPhoto());
  assert.equal(result.requiresSelection, true);
  assert.deepEqual(result.matches, []);
  assert.deepEqual(result.detections.map((d) => d.bbox), [[1, 2, 30, 40], [50, 2, 90, 40]]);
  const [url, init] = fetchMock.mock.calls[0].arguments;
  assert.match(String(url), /\/api\/v1\/searches$/);
  assert.equal(init.body.get("bbox"), null);
  assert.ok(init.body.get("image"));
});

test("searching a chosen dog sends its bbox unchanged", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => json({
    requiresSelection: false,
    matches: [match],
    detections: [{ detectionIndex: 0, bbox: [50, 2, 90, 40] }],
  }));
  const result = await searchByImage(dogPhoto(), undefined, [50, 2, 90, 40]);
  assert.equal(fetchMock.mock.calls[0].arguments[1].body.get("bbox"), "50,2,90,40");
  assert.equal(result.requiresSelection, false);
  assert.equal(result.matches.length, 1);
  assert.match(result.matches[0].imageUrl, /^https?:\/\/.+\/api\/v1\/reports\/.+\/image$/);
});

test("a photo without a detected dog keeps a null bbox", async (t) => {
  t.mock.method(globalThis, "fetch", async () => json({
    requiresSelection: false, matches: [], detections: [{ detectionIndex: 0, bbox: null }],
  }));
  const result = await searchByImage(dogPhoto());
  assert.deepEqual(result.detections, [{ detectionIndex: 0, bbox: null }]);
});

test("retries once when the AI is busy", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls += 1;
    return calls === 1
      ? json({ error: { code: "ai_busy", message: "La IA está ocupada.", requestId: "x" } }, 503)
      : json({ requiresSelection: false, matches: [match], detections: [] });
  });
  const result = await searchByImage(dogPhoto(), undefined, [1, 2, 30, 40]);
  assert.equal(calls, 2);
  assert.equal(result.matches.length, 1);
});

test("surfaces the API error message without retrying other errors", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    json({ error: { code: "invalid_bbox", message: "El recuadro no cabe en la imagen.", requestId: "x" } }, 400));
  await assert.rejects(searchByImage(dogPhoto(), undefined, [0, 0, 9999, 9999]), /no cabe/);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("rejects empty files before calling the API", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => json({}));
  await assert.rejects(searchByImage(new File([], "empty.png", { type: "image/png" })), /vacía/);
  assert.equal(fetchMock.mock.callCount(), 0);
});
