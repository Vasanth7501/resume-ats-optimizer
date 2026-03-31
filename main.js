/**
 * Resume ATS Optimizer — Frontend Script
 * ========================================
 * Handles:
 * - File drag & drop + click upload
 * - Form submission via fetch (AJAX)
 * - Rendering results (score ring, keywords, suggestions, rewrite)
 * - Copy-to-clipboard for rewritten resume
 * - Animated loading steps
 */


// ─── DOM References ───────────────────────────────────────────────────────────
const form         = document.getElementById("analyzeForm");
const fileInput    = document.getElementById("resumeFile");
const uploadZone   = document.getElementById("uploadZone");
const uploadFilename = document.getElementById("uploadFilename");
const analyzeBtn   = document.getElementById("analyzeBtn");
const errorBox     = document.getElementById("errorBox");

const placeholder  = document.getElementById("resultsPlaceholder");
const loadingState = document.getElementById("loadingState");
const resultsContent = document.getElementById("resultsContent");


// ─── File Upload: Drag & Drop ────────────────────────────────────────────────

// Highlight drop zone when file is dragged over it
uploadZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadZone.classList.add("dragging");
});

uploadZone.addEventListener("dragleave", () => {
  uploadZone.classList.remove("dragging");
});

// Handle dropped file
uploadZone.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadZone.classList.remove("dragging");

  const file = e.dataTransfer.files[0];
  if (file) setFile(file);
});

// Also allow clicking the entire zone to open file picker
uploadZone.addEventListener("click", (e) => {
  // Don't double-trigger if user clicked the text link
  if (e.target.classList.contains("upload-link")) return;
  fileInput.click();
});

// When file is selected via the hidden input
fileInput.addEventListener("change", () => {
  if (fileInput.files[0]) setFile(fileInput.files[0]);
});

/**
 * Assigns a file to the hidden input and shows its name.
 * We create a new DataTransfer to set the file on the actual input.
 */
function setFile(file) {
  // Validate extension client-side for quick feedback
  const ext = file.name.split(".").pop().toLowerCase();
  if (!["pdf", "docx"].includes(ext)) {
    showError("Please upload a PDF or DOCX file.");
    return;
  }

  // Assign file to input (needed for FormData)
  const dt = new DataTransfer();
  dt.items.add(file);
  fileInput.files = dt.files;

  // Show filename in upload zone
  uploadFilename.textContent = `✓ ${file.name}`;
  clearError();
}


// ─── Form Submission ──────────────────────────────────────────────────────────

form.addEventListener("submit", async (e) => {
  e.preventDefault();   // Prevent page reload
  clearError();

  // Validate: file must be selected
  if (!fileInput.files[0]) {
    showError("Please upload your resume (PDF or DOCX).");
    return;
  }

  // Validate: job description must be filled
  const jobDesc = document.getElementById("jobDesc").value.trim();
  if (!jobDesc) {
    showError("Please paste a job description.");
    return;
  }

  // Show loading state
  setUIState("loading");
  analyzeBtn.disabled = true;

  // Start the loading step animation
  startLoadingAnimation();

  try {
    // Build FormData object (handles file + text together)
    const formData = new FormData(form);

    // Send POST request to /analyze
    const response = await fetch("/analyze", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      // Server returned an error
      throw new Error(data.error || "An unknown error occurred.");
    }

    // Render the results
    renderResults(data);
    setUIState("results");

  } catch (err) {
    showError(err.message || "Something went wrong. Please try again.");
    setUIState("placeholder");
  } finally {
    analyzeBtn.disabled = false;
  }
});


// ─── Loading Steps Animation ──────────────────────────────────────────────────

let loadingInterval = null;

function startLoadingAnimation() {
  const steps = document.querySelectorAll(".loading-step");
  let current = 0;

  // Reset all steps
  steps.forEach(s => s.classList.remove("active"));
  steps[0].classList.add("active");

  // Advance through steps every 1.5s
  loadingInterval = setInterval(() => {
    steps[current].classList.remove("active");
    current = (current + 1) % steps.length;
    steps[current].classList.add("active");
  }, 1500);
}

function stopLoadingAnimation() {
  clearInterval(loadingInterval);
}


// ─── UI State Switcher ─────────────────────────────────────────────────────────

/**
 * Shows the correct panel in the results area.
 * States: "placeholder" | "loading" | "results"
 */
function setUIState(state) {
  placeholder.style.display    = state === "placeholder" ? "flex" : "none";
  loadingState.style.display   = state === "loading"     ? "flex" : "none";
  resultsContent.style.display = state === "results"     ? "flex" : "none";

  if (state !== "loading") stopLoadingAnimation();
}


// ─── Render Results ────────────────────────────────────────────────────────────

/**
 * Takes the JSON response from the server and populates all result sections.
 * @param {Object} data - The analysis result from OpenAI
 */
function renderResults(data) {
  // 1. ATS Score
  renderScore(data.ats_score || 0);

  // 2. Matching Keywords
  renderKeywords(
    data.matching_keywords || [],
    document.getElementById("matchingKeywords"),
    "found"
  );

  // 3. Missing Keywords
  renderKeywords(
    data.missing_keywords || [],
    document.getElementById("missingKeywords"),
    "missing"
  );

  // 4. Suggestions
  renderSuggestions(data.suggestions || []);

  // 5. Rewritten Resume
  document.getElementById("rewrittenResume").textContent =
    data.rewritten_resume || "No rewritten resume provided.";
}


/**
 * Animates the circular score ring and shows the percentage.
 */
function renderScore(score) {
  // Clamp score between 0 and 100
  const s = Math.max(0, Math.min(100, score));

  // The circumference of the ring (r=50): 2 * π * 50 ≈ 314
  const circumference = 314;
  const offset = circumference - (s / 100) * circumference;

  // Animate after a short delay so the transition plays
  setTimeout(() => {
    document.getElementById("scoreRing").style.strokeDashoffset = offset;
    document.getElementById("scoreNumber").textContent = `${s}%`;
  }, 150);

  // Score label based on percentage
  const labelEl = document.getElementById("scoreLabel");
  if (s >= 80) {
    labelEl.textContent = "Excellent ATS Match";
    labelEl.style.color = "var(--green)";
  } else if (s >= 60) {
    labelEl.textContent = "Good — Some Gaps";
    labelEl.style.color = "var(--amber)";
  } else if (s >= 40) {
    labelEl.textContent = "Needs Improvement";
    labelEl.style.color = "#f5a623";
  } else {
    labelEl.textContent = "Poor Match — Rework Required";
    labelEl.style.color = "var(--red)";
  }
}


/**
 * Renders a list of keyword tags inside a container.
 * @param {string[]} keywords - Array of keyword strings
 * @param {HTMLElement} container - Where to inject the tags
 * @param {string} type - "found" | "missing" (determines tag color)
 */
function renderKeywords(keywords, container, type) {
  container.innerHTML = "";

  if (!keywords.length) {
    container.innerHTML = `<span style="font-size:12px;color:var(--text-3);">None</span>`;
    return;
  }

  keywords.forEach(kw => {
    const tag = document.createElement("span");
    tag.className = `keyword-tag ${type}`;
    tag.textContent = kw;
    container.appendChild(tag);
  });
}


/**
 * Renders numbered suggestions as <li> elements.
 */
function renderSuggestions(suggestions) {
  const list = document.getElementById("suggestionsList");
  list.innerHTML = "";

  if (!suggestions.length) {
    list.innerHTML = `<li>No suggestions available.</li>`;
    return;
  }

  suggestions.forEach(tip => {
    const li = document.createElement("li");
    li.textContent = tip;
    list.appendChild(li);
  });
}


// ─── Copy Rewritten Resume ─────────────────────────────────────────────────────

function copyResume() {
  const text = document.getElementById("rewrittenResume").textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById("copyBtn");
    btn.textContent = "Copied!";
    btn.style.color = "var(--green)";
    btn.style.borderColor = "var(--green)";

    setTimeout(() => {
      btn.textContent = "Copy";
      btn.style.color = "";
      btn.style.borderColor = "";
    }, 2000);
  });
}


// ─── Error Helpers ─────────────────────────────────────────────────────────────

function showError(message) {
  errorBox.textContent = message;
  errorBox.style.display = "block";
}

function clearError() {
  errorBox.textContent = "";
  errorBox.style.display = "none";
}
