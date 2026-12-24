const list = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const savedCount = document.getElementById("saved-count");
const savedEmpty = document.getElementById("saved-empty");
const search = document.getElementById("search");
const errorBox = document.getElementById("error");

let savedJobs = [];
let currentJobs = [];

function formatJob(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

function setError(message = "") {
  errorBox.textContent = message;
}

function renderJobs() {
  const savedIds = new Set(savedJobs.map((j) => j.id));
  list.innerHTML = "";

  for (const job of currentJobs) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const btn = document.createElement("button");
    const isSaved = savedIds.has(job.id);
    btn.type = "button";
    btn.textContent = isSaved ? "Saved" : "Save";
    btn.disabled = isSaved;
    btn.addEventListener("click", () => saveJob(job.id));

    li.append(text, btn);
    list.append(li);
  }
}

function renderSaved() {
  savedCount.textContent = String(savedJobs.length);
  savedEmpty.hidden = savedJobs.length > 0;
  savedList.innerHTML = "";

  for (const job of savedJobs) {
    const li = document.createElement("li");
    const text = document.createElement("span");
    text.textContent = formatJob(job);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Remove";
    btn.addEventListener("click", () => removeJob(job.id));

    li.append(text, btn);
    savedList.append(li);
  }
}

async function fetchJobs(query = "") {
  const res = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error("Failed to load jobs");
  currentJobs = await res.json();
  renderJobs();
}

async function fetchSaved() {
  const res = await fetch("/api/saved");
  if (!res.ok) throw new Error("Failed to load saved jobs");
  savedJobs = await res.json();
  renderSaved();
  renderJobs();
}

async function saveJob(jobId) {
  setError("");
  try {
    const res = await fetch("/api/saved", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Could not save job");
    }
    await fetchSaved();
  } catch (err) {
    setError(err.message);
  }
}

async function removeJob(jobId) {
  setError("");
  try {
    const res = await fetch(`/api/saved/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Could not remove job");
    }
    await fetchSaved();
  } catch (err) {
    setError(err.message);
  }
}

search.addEventListener("input", () => {
  setError("");
  fetchJobs(search.value).catch((err) => setError(err.message));
});

Promise.all([fetchSaved(), fetchJobs()]).catch((err) => setError(err.message));