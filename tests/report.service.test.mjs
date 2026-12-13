import assert from "node:assert/strict";
import { test } from "node:test";
import { reportFoundDog, validateReport } from "../src/services/report.service.ts";

function validReport() {
  const data = new FormData();
  data.set("image", new File(["fixture"], "dog.png", { type: "image/png" }));
  data.set("location", "Providencia, plaza de referencia");
  data.set("description", "Perrito café con collar azul");
  return data;
}

test("accepts a report without optional contact and posts it to the API", async (t) => {
  const data = validReport();
  assert.equal(validateReport(data), null);
  const apiResult = { id: "r1", location: "Providencia", description: "x", contactName: null, contactPhone: null, imageUrl: "/api/v1/reports/r1/image", createdAt: "2026-01-01T00:00:00Z" };
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(apiResult), { status: 201 }));
  const result = await reportFoundDog(data);
  assert.equal(result.id, "r1");
  assert.equal(fetchMock.mock.callCount(), 1);
  const [url, init] = fetchMock.mock.calls[0].arguments;
  assert.match(String(url), /\/api\/v1\/reports$/);
  assert.equal(init.method, "POST");
});

test("surfaces the API error message when the report fails", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ error: { message: "Imagen inválida" } }), { status: 422 }));
  await assert.rejects(reportFoundDog(validReport()), /Imagen inválida/);
});

test("rejects missing, empty, oversized or unsupported photos", () => {
  for (const file of [null, new File([], "empty.png", { type: "image/png" }), new File([new Uint8Array(5242881)], "large.png", { type: "image/png" }), new File(["text"], "note.txt", { type: "text/plain" })]) {
    const data = validReport();
    if (file) data.set("image", file); else data.delete("image");
    assert.ok(validateReport(data));
  }
});

test("rejects whitespace-only and oversized required fields", () => {
  for (const [name, value] of [["location", "   "], ["description", "\n"], ["location", "x".repeat(201)], ["description", "x".repeat(1001)]]) {
    const data = validReport();
    data.set(name, value);
    assert.ok(validateReport(data));
  }
});

test("accepts optional contact and rejects oversized values", () => {
  const data = validReport();
  data.set("contactName", "Persona de prueba");
  data.set("contactPhone", "+56 9 0000 0000");
  assert.equal(validateReport(data), null);
  data.set("contactPhone", "1".repeat(41));
  assert.ok(validateReport(data));
});
