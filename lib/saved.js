// Persistence for saved job IDs in a local JSON file.
import { readFile, rename, writeFile } from "node:fs/promises";
import { findJob } from "./jobs.js";

const DEFAULT_SAVED_FILE = new URL("../saved-jobs.json", import.meta.url);

export async function loadSavedIds(filePath = DEFAULT_SAVED_FILE) {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeSavedIds(ids, filePath = DEFAULT_SAVED_FILE) {
  const target = filePath instanceof URL ? filePath : String(filePath);
  const tempPath =
    target instanceof URL
      ? new URL(`${target.href}.${process.pid}.${Date.now()}.tmp`)
      : `${target}.${process.pid}.${Date.now()}.tmp`;

  await writeFile(tempPath, JSON.stringify(ids, null, 2) + "\n", "utf8");
  await rename(tempPath, target);
}

export async function saveJobId(jobId, filePath = DEFAULT_SAVED_FILE) {
  const ids = await loadSavedIds(filePath);
  if (ids.includes(jobId)) {
    return { ids, added: false };
  }
  const next = [...ids, jobId];
  await writeSavedIds(next, filePath);
  return { ids: next, added: true };
}

export async function removeSavedJobId(jobId, filePath = DEFAULT_SAVED_FILE) {
  const ids = await loadSavedIds(filePath);
  if (!ids.includes(jobId)) {
    return { ids, removed: false };
  }
  const next = ids.filter((id) => id !== jobId);
  await writeSavedIds(next, filePath);
  return { ids: next, removed: true };
}

export function resolveSavedJobs(jobs, savedIds) {
  return savedIds.map((id) => findJob(jobs, id)).filter(Boolean);
}