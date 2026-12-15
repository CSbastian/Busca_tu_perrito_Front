import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

// Node runs these TypeScript sources directly, without Next's extension resolution.
const hooks = registerHooks({
  load(url, context, next) {
    if (!url.endsWith("/api.client.ts")) return next(url, context);
    // ApiError uses constructor parameter properties, which need transformation.
    const source = stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), {
      mode: "transform",
    });
    return { format: "module", source, shortCircuit: true };
  },
  resolve(specifier, context, next) {
    if (["./api.client", "./reports.api"].includes(specifier)) {
      return next(specifier + ".ts", context);
    }
    return next(specifier, context);
  },
});
const { searchReportsByImage } =
  await import("../src/services/searches.api.ts");
hooks.deregister();

const file = new File(["fixture"], "dogs.png", { type: "image/png" });
const detections = [
  { detectionIndex: 0, bbox: [0, 0, 120, 120] },
  { detectionIndex: 1, bbox: [120, 0, 240, 120] },
];

test("selecting a dog keeps the original image and radius", async (t) => {
  const filter = { latitude: -33, longitude: -70, radiusKm: 5 };
  const fetch = t.mock.method(globalThis, "fetch", async (_, { body }) =>
    Response.json(
      body.has("bbox")
        ? { matches: [] }
        : { requiresSelection: true, matches: [], detections },
    ),
  );
  const first = await searchReportsByImage(file, filter);
  assert.equal(first.requiresSelection, true);
  const second = await searchReportsByImage(
    file,
    filter,
    first.detections[1].bbox,
  );
  assert.equal(second.requiresSelection, false);
  const [initial, selected] = fetch.mock.calls.map(
    (call) => call.arguments[1].body,
  );
  assert.equal(initial.has("bbox"), false);
  assert.equal(selected.get("bbox"), "120,0,240,120");
  for (const form of [initial, selected]) {
    assert.equal(form.get("image"), file);
    for (const [key, value] of Object.entries(filter))
      assert.equal(form.get(key), String(value));
  }
});

test("rejects invalid crops before asking the user to select", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      requiresSelection: true,
      matches: [],
      detections: [
        detections[0],
        { detectionIndex: 1, bbox: [50, 0, 20, 120] },
      ],
    }),
  );
  await assert.rejects(searchReportsByImage(file), /Detecciones/);
});
