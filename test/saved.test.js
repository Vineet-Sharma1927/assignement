import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";
import { loadSavedIds, removeSavedJobId, saveJobId } from "../lib/saved.js";

let tempDir;
let savedFile;
let server;
let baseUrl;

before(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "job-board-test-"));
  savedFile = join(tempDir, "saved-jobs.json");
  server = createApp({ savedFile });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(tempDir, { recursive: true, force: true });
});

test("storage: missing file returns empty list and deduplicates saves", async () => {
  const unitFile = join(tempDir, "unit-saved.json");
  assert.deepEqual(await loadSavedIds(unitFile), []);

  const first = await saveJobId("j1", unitFile);
  assert.equal(first.added, true);
  assert.deepEqual(first.ids, ["j1"]);

  const duplicate = await saveJobId("j1", unitFile);
  assert.equal(duplicate.added, false);
  assert.deepEqual(duplicate.ids, ["j1"]);

  const removed = await removeSavedJobId("j1", unitFile);
  assert.equal(removed.removed, true);
  assert.deepEqual(removed.ids, []);
});

test("API: GET /api/saved starts empty", async () => {
  const res = await fetch(`${baseUrl}/api/saved`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});

test("API: POST /api/saved saves a job and deduplicates repeats", async () => {
  const res1 = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: "j2" }),
  });
  assert.equal(res1.status, 201);
  const job = await res1.json();
  assert.equal(job.id, "j2");
  assert.equal(job.company, "Kite Learning");

  // Saving the same job twice keeps one copy
  const res2 = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: "j2" }),
  });
  assert.equal(res2.status, 200);

  const listRes = await fetch(`${baseUrl}/api/saved`);
  const saved = await listRes.json();
  assert.equal(saved.length, 1);
  assert.equal(saved[0].id, "j2");
});

test("API: POST /api/saved rejects unknown jobId and invalid payloads", async () => {
  const unknown = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: "does-not-exist" }),
  });
  assert.equal(unknown.status, 404);
  const unknownBody = await unknown.json();
  assert.ok(unknownBody.error);

  const missingId = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(missingId.status, 400);

  const badJson = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not-json",
  });
  assert.equal(badJson.status, 400);
});

test("API: saved jobs persist across server restarts", async () => {
  const secondServer = createApp({ savedFile });
  await new Promise((resolve) => secondServer.listen(0, resolve));
  const { port } = secondServer.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/saved`);
    assert.equal(res.status, 200);
    const saved = await res.json();
    assert.deepEqual(saved.map((j) => j.id), ["j2"]);
  } finally {
    await new Promise((resolve) => secondServer.close(resolve));
  }
});

test("API: DELETE /api/saved/:jobId removes saved job and returns 404 when absent", async () => {
  const del1 = await fetch(`${baseUrl}/api/saved/j2`, { method: "DELETE" });
  assert.equal(del1.status, 200);
  assert.deepEqual(await del1.json(), { removed: "j2" });

  const del2 = await fetch(`${baseUrl}/api/saved/j2`, { method: "DELETE" });
  assert.equal(del2.status, 404);

  const listRes = await fetch(`${baseUrl}/api/saved`);
  assert.deepEqual(await listRes.json(), []);
});