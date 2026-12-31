/* ============================================================
   notes.js  -  love notes, surprise letter & owner passcode lock
   ------------------------------------------------------------
   - Notes live in localStorage ("angelNotes") merged with
     PUBLISHED_MESSAGES from messages.js.
   - Public home page is read-only (no open writer CTA).
   - Owner Studio (write.html) is protected by a passcode gate
     whose hash can be changed anytime inside Keeper Settings.
   ============================================================ */

const STORAGE_KEY = "angelNotes";
const PASSCODE_STORAGE_KEY = "angelKeeperPassHash";
const SESSION_UNLOCK_KEY = "angelKeeperUnlocked";
const DEFAULT_PASSCODE = "angel";

const NOTE_FLOWERS = [
  "🪻", "🌹", "🌷", "🌻", "🌼", "🌺", "🪷", "🌸", "💐", "💮"
];

/* ---------- Passcode hash helper (works on http & file://) ---------- */
function simpleHash(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return "h-" + (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

function getStoredPassHash() {
  try {
    return localStorage.getItem(PASSCODE_STORAGE_KEY) || simpleHash(DEFAULT_PASSCODE);
  } catch (e) {
    return simpleHash(DEFAULT_PASSCODE);
  }
}

function setStoredPasscode(newCode) {
  localStorage.setItem(PASSCODE_STORAGE_KEY, simpleHash(newCode));
}

function isKeeperUnlocked() {
  try {
    return sessionStorage.getItem(SESSION_UNLOCK_KEY) === "1";
  } catch (e) {
    return false;
  }
}

function setKeeperUnlocked(flag) {
  try {
    if (flag) sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
    else sessionStorage.removeItem(SESSION_UNLOCK_KEY);
  } catch (e) {
    // ignore storage errors
  }
}

/* ---------- Read and save notes ---------- */
function getPublishedNotes() {
  return typeof PUBLISHED_MESSAGES !== "undefined" && Array.isArray(PUBLISHED_MESSAGES)
    ? PUBLISHED_MESSAGES
    : [];
}

function getLocalNotes() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveLocalNotes(notes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function addNote(text, flower) {
  const notes = getLocalNotes();
  notes.push({
    id: Date.now(),
    text: text,
    date: new Date().toISOString(),
    flower: flower || NOTE_FLOWERS[Math.floor(Math.random() * NOTE_FLOWERS.length)]
  });
  saveLocalNotes(notes);
}

function updateLocalNote(id, newText, newFlower) {
  const updated = getLocalNotes().map(function (note) {
    if (note.id !== id) return note;
    return Object.assign({}, note, {
      text: newText,
      flower: newFlower || note.flower
    });
  });
  saveLocalNotes(updated);
}

function deleteLocalNote(id) {
  const remaining = getLocalNotes().filter(function (note) {
    return note.id !== id;
  });
  saveLocalNotes(remaining);
}

function getAllNotes() {
  const all = [...getPublishedNotes()];
  getLocalNotes().forEach(function (note) {
    if (!all.some(function (n) { return n.id === note.id; })) {
      all.push(note);
    }
  });
  return all.sort(function (a, b) { return b.id - a.id; });
}

function isPublishedNote(id) {
  return getPublishedNotes().some(function (note) {
    return note.id === id;
  });
}

/* ---------- Formatting helpers ---------- */
function formatDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso || "";
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function getDayKey(iso) {
  if (typeof iso === "string" && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
    return iso.slice(0, 10);
  }
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "unknown";
  return d.toISOString().slice(0, 10);
}

function groupNotesByDay(notes) {
  const map = new Map();
  notes.forEach(function (note) {
    const key = getDayKey(note.date);
    if (!map.has(key)) {
      map.set(key, { dayKey: key, dateIso: note.date, notes: [] });
    }
    map.get(key).notes.push(note);
  });
  return Array.from(map.values()).sort(function (a, b) {
    return b.dayKey.localeCompare(a.dayKey);
  });
}

function formatNoteCount(count) {
  if (count === 0) return "No notes saved yet";
  if (count === 1) return "1 note saved";
  return count + " notes saved";
}

function pickFlower(note, index) {
  if (note && note.flower) return note.flower;
  return NOTE_FLOWERS[index % NOTE_FLOWERS.length];
}

/* ---------- Render notes ---------- */
function renderNotes(container, limit, options) {
  const opts = options || {};
  let notes = getAllNotes();
  if (limit) notes = notes.slice(0, limit);

  container.innerHTML = "";

  if (notes.length === 0) {
    const empty = document.createElement("div");
    empty.className = "notes-empty-card";

    const emoji = document.createElement("div");
    emoji.className = "notes-empty-emoji";
    emoji.setAttribute("aria-hidden", "true");
    emoji.textContent = "🪻";

    const message = document.createElement("p");
    message.textContent = opts.emptyText || "No notes yet — the first letter is on its way.";

    empty.appendChild(emoji);
    empty.appendChild(message);
    container.appendChild(empty);
    return;
  }

  notes.forEach(function (note, index) {
    const published = isPublishedNote(note.id);
    const card = document.createElement("article");
    card.className = "note";
    card.style.animationDelay = Math.min(index * 0.05, 0.4) + "s";

    const header = document.createElement("div");
    header.className = "note-header";

    const flower = document.createElement("span");
    flower.className = "note-flower";
    flower.setAttribute("aria-hidden", "true");
    flower.textContent = pickFlower(note, index);
    header.appendChild(flower);

    if (opts.showManagement) {
      const badge = document.createElement("span");
      badge.className = published ? "note-badge is-published" : "note-badge";
      badge.textContent = published ? "Published" : "This browser";
      header.appendChild(badge);
    }

    const p = document.createElement("p");
    p.textContent = note.text;

    const footer = document.createElement("div");
    footer.className = "note-footer";

    const date = document.createElement("small");
    date.className = "note-date";
    date.textContent = formatDate(note.date);
    footer.appendChild(date);

    if (opts.showManagement && !published) {
      const actions = document.createElement("div");
      actions.className = "note-card-actions";

      if (typeof opts.onEdit === "function") {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "note-action-btn";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", function () {
          opts.onEdit(note);
        });
        actions.appendChild(editBtn);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "note-action-btn is-danger";
      delBtn.textContent = "Delete";
      delBtn.setAttribute("aria-label", "Delete this local note");

      let armed = false;
      let timer = null;

      delBtn.addEventListener("click", function () {
        if (!armed) {
          armed = true;
          delBtn.textContent = "Confirm";
          delBtn.classList.add("is-confirm");
          timer = setTimeout(function () {
            armed = false;
            delBtn.textContent = "Delete";
            delBtn.classList.remove("is-confirm");
          }, 3500);
          return;
        }
        clearTimeout(timer);
        deleteLocalNote(note.id);
        if (typeof opts.onChange === "function") opts.onChange();
      });

      actions.appendChild(delBtn);
      footer.appendChild(actions);
    }

    card.appendChild(header);
    card.appendChild(p);
    card.appendChild(footer);
    container.appendChild(card);
  });
}

/* ---------- Build & download messages.js ---------- */
function buildMessagesFileContent() {
  const header =
    "/* ============================================================\n" +
    "   messages.js  -  the notes that are PUBLISHED for Angel to see.\n" +
    "   The Keeper's Desk (write.html) can publish a fresh copy of this\n" +
    "   file directly to GitHub (or download it as a backup).\n" +
    "   ============================================================ */\n";

  return (
    header +
    "const PUBLISHED_MESSAGES = " +
    JSON.stringify(getAllNotes().reverse(), null, 2) +
    ";\n"
  );
}

function downloadMessagesFile() {
  const content = buildMessagesFileContent();
  const blob = new Blob([content], { type: "text/javascript" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "messages.js";
  link.click();
  URL.revokeObjectURL(link.href);
}

/* ---------- Home page wiring (day-by-day slideshow + view all + surprise note) ---------- */
const homeList = document.getElementById("notes-list");
const slideshowRoot = document.getElementById("notes-slideshow");
if (homeList || slideshowRoot) {
  const countEl = document.getElementById("notes-count");
  const surpriseBtn = document.getElementById("surprise-btn");
  const overlay = document.getElementById("spotlight-overlay");
  const spotlightFlower = document.getElementById("spotlight-flower");
  const spotlightText = document.getElementById("spotlight-text");
  const spotlightDate = document.getElementById("spotlight-date");
  const spotlightAnother = document.getElementById("spotlight-another");
  const spotlightClose = document.getElementById("spotlight-close");

  // Slideshow elements
  const slideDateEl = document.getElementById("slideshow-day-date");
  const slideCounterEl = document.getElementById("slideshow-counter");
  const slideStageEl = document.getElementById("slideshow-stage");
  const slideDotsEl = document.getElementById("slideshow-dots");
  const slidePrevBtn = document.getElementById("slideshow-prev");
  const slideNextBtn = document.getElementById("slideshow-next");
  const modeSlideBtn = document.getElementById("notes-mode-slide");
  const modeGridBtn = document.getElementById("notes-mode-grid");

  let lastNoteId = null;
  let dayGroups = [];
  let currentDayIdx = 0;

  function renderSlideshowDots() {
    if (!slideDotsEl) return;
    slideDotsEl.innerHTML = "";
    if (dayGroups.length <= 1) return;
    dayGroups.forEach(function (group, idx) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "slideshow-dot" + (idx === currentDayIdx ? " is-active" : "");
      dot.setAttribute("aria-label", "Go to " + formatDate(group.dateIso));
      dot.title = formatDate(group.dateIso);
      dot.addEventListener("click", function () {
        currentDayIdx = idx;
        renderCurrentDaySlide();
      });
      slideDotsEl.appendChild(dot);
    });
  }

  function renderCurrentDaySlide() {
    if (!slideshowRoot || !slideStageEl) return;
    if (dayGroups.length === 0) {
      if (slideDateEl) slideDateEl.textContent = "Waiting for the first note";
      if (slideCounterEl) slideCounterEl.textContent = "0 days";
      slideStageEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "slideshow-card";
      const p = document.createElement("p");
      p.className = "slideshow-card-text";
      p.textContent = "No notes yet — the first letter is on its way.";
      empty.appendChild(p);
      slideStageEl.appendChild(empty);
      if (slidePrevBtn) slidePrevBtn.disabled = true;
      if (slideNextBtn) slideNextBtn.disabled = true;
      renderSlideshowDots();
      return;
    }

    if (currentDayIdx >= dayGroups.length) currentDayIdx = 0;
    if (currentDayIdx < 0) currentDayIdx = dayGroups.length - 1;

    const group = dayGroups[currentDayIdx];
    const totalDays = dayGroups.length;
    const noteWord = group.notes.length === 1 ? "1 note" : group.notes.length + " notes";

    if (slideDateEl) slideDateEl.textContent = formatDate(group.dateIso);
    if (slideCounterEl) {
      slideCounterEl.textContent = "Day " + (currentDayIdx + 1) + " of " + totalDays + " · " + noteWord;
    }
    if (slidePrevBtn) slidePrevBtn.disabled = totalDays < 2;
    if (slideNextBtn) slideNextBtn.disabled = totalDays < 2;

    slideStageEl.innerHTML = "";
    group.notes.forEach(function (note, idx) {
      const card = document.createElement("article");
      card.className = "slideshow-card";
      card.style.animationDelay = (idx * 0.06) + "s";

      const flower = document.createElement("div");
      flower.className = "slideshow-card-flower";
      flower.setAttribute("aria-hidden", "true");
      flower.textContent = pickFlower(note, currentDayIdx + idx);

      const text = document.createElement("p");
      text.className = "slideshow-card-text";
      text.textContent = note.text;

      const date = document.createElement("small");
      date.className = "slideshow-card-date";
      date.textContent = formatDate(note.date);

      card.appendChild(flower);
      card.appendChild(text);
      card.appendChild(date);
      slideStageEl.appendChild(card);
    });

    renderSlideshowDots();
  }

  function setNotesViewMode(mode) {
    const isSlide = mode === "slide";
    if (slideshowRoot) slideshowRoot.hidden = !isSlide;
    if (homeList) homeList.hidden = isSlide;
    if (modeSlideBtn) {
      modeSlideBtn.classList.toggle("is-active", isSlide);
      modeSlideBtn.setAttribute("aria-pressed", String(isSlide));
    }
    if (modeGridBtn) {
      modeGridBtn.classList.toggle("is-active", !isSlide);
      modeGridBtn.setAttribute("aria-pressed", String(!isSlide));
    }
  }

  function refreshHome() {
    const allNotes = getAllNotes();
    dayGroups = groupNotesByDay(allNotes);

    renderCurrentDaySlide();

    if (homeList) {
      renderNotes(homeList, null, {
        emptyText: "No notes yet — the first letter is on its way."
      });
    }
    if (countEl) {
      const dayLabel = dayGroups.length === 1 ? "1 day" : dayGroups.length + " days";
      countEl.textContent = formatNoteCount(allNotes.length) + " · " + dayLabel;
    }
    if (surpriseBtn) surpriseBtn.hidden = allNotes.length === 0;
    if (spotlightAnother) spotlightAnother.hidden = allNotes.length < 2;
  }

  function showRandomNote() {
    const allNotes = getAllNotes();
    if (allNotes.length === 0 || !overlay) return;

    let pool = allNotes;
    if (allNotes.length > 1 && lastNoteId !== null) {
      pool = allNotes.filter(function (note) { return note.id !== lastNoteId; });
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastNoteId = chosen.id;

    spotlightFlower.textContent = pickFlower(chosen, Math.floor(Math.random() * NOTE_FLOWERS.length));
    spotlightText.textContent = chosen.text;
    spotlightDate.textContent = formatDate(chosen.date);

    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    spotlightClose.focus();
  }

  function closeSpotlight() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    if (surpriseBtn) surpriseBtn.focus();
  }

  refreshHome();
  setNotesViewMode("slide");

  if (slidePrevBtn) {
    slidePrevBtn.addEventListener("click", function () {
      currentDayIdx -= 1;
      renderCurrentDaySlide();
    });
  }
  if (slideNextBtn) {
    slideNextBtn.addEventListener("click", function () {
      currentDayIdx += 1;
      renderCurrentDaySlide();
    });
  }
  if (slideshowRoot) {
    slideshowRoot.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        currentDayIdx -= 1;
        renderCurrentDaySlide();
      } else if (e.key === "ArrowRight") {
        currentDayIdx += 1;
        renderCurrentDaySlide();
      }
    });
  }
  if (modeSlideBtn) modeSlideBtn.addEventListener("click", function () { setNotesViewMode("slide"); });
  if (modeGridBtn) modeGridBtn.addEventListener("click", function () { setNotesViewMode("grid"); });

  if (surpriseBtn) surpriseBtn.addEventListener("click", showRandomNote);
  if (spotlightAnother) spotlightAnother.addEventListener("click", showRandomNote);
  if (spotlightClose) spotlightClose.addEventListener("click", closeSpotlight);
  if (overlay) {
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeSpotlight();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay.classList.contains("is-open")) {
        closeSpotlight();
      }
    });
  }
}

/* ---------- Owner Studio (write.html) lock screen & notes desk ---------- */
const lockScreen = document.getElementById("lock-screen");
const studioShell = document.getElementById("studio-shell");

if (lockScreen && studioShell) {
  const lockForm = document.getElementById("lock-form");
  const lockInput = document.getElementById("lock-input");
  const lockError = document.getElementById("lock-error");
  const lockNowBtn = document.getElementById("lock-now-btn");

  function syncLockState() {
    const unlocked = isKeeperUnlocked();
    lockScreen.hidden = unlocked;
    studioShell.hidden = !unlocked;
    if (!unlocked && lockInput) {
      lockInput.value = "";
      lockInput.focus();
    }
  }

  lockForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const attempt = (lockInput.value || "").trim();
    if (!attempt) {
      lockError.textContent = "Please enter your keeper passcode.";
      return;
    }
    if (simpleHash(attempt) === getStoredPassHash()) {
      lockError.textContent = "";
      setKeeperUnlocked(true);
      syncLockState();
    } else {
      lockError.textContent = "That passcode didn't match — try again.";
      lockInput.select();
    }
  });

  if (lockNowBtn) {
    lockNowBtn.addEventListener("click", function () {
      setKeeperUnlocked(false);
      syncLockState();
    });
  }

  // Studio tab switching
  const tabBtns = document.querySelectorAll(".studio-tab");
  const panels = document.querySelectorAll(".studio-panel");
  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      panels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== target; });
    });
  });

  // Passcode change form
  const passForm = document.getElementById("passcode-form");
  if (passForm) {
    const newPassInput = document.getElementById("new-passcode-input");
    const confirmPassInput = document.getElementById("confirm-passcode-input");
    const passStatus = document.getElementById("passcode-status");

    passForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const val = (newPassInput.value || "").trim();
      const confirm = (confirmPassInput.value || "").trim();
      if (val.length < 3) {
        passStatus.classList.add("is-error");
        passStatus.textContent = "Use at least 3 characters for your passcode.";
        return;
      }
      if (val !== confirm) {
        passStatus.classList.add("is-error");
        passStatus.textContent = "Passcodes don't match yet.";
        return;
      }
      setStoredPasscode(val);
      newPassInput.value = "";
      confirmPassInput.value = "";
      passStatus.classList.remove("is-error");
      passStatus.textContent = "Passcode updated for this browser.";
    });
  }

  syncLockState();
}

/* ---------- Notes composer inside Owner Studio ---------- */
const form = document.getElementById("note-form");
if (form) {
  const box = document.getElementById("note-text");
  const status = document.getElementById("note-status");
  const history = document.getElementById("history");
  const historyCount = document.getElementById("history-count");
  const charCount = document.getElementById("char-count");
  const downloadBtn = document.getElementById("download-btn");
  const saveBtn = document.getElementById("save-note-btn");
  const cancelEditBtn = document.getElementById("cancel-edit-btn");
  const flowerPicker = document.getElementById("flower-picker");

  let selectedFlower = NOTE_FLOWERS[0];
  let editingNoteId = null;

  if (flowerPicker) {
    NOTE_FLOWERS.forEach(function (em, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flower-choice" + (idx === 0 ? " is-selected" : "");
      btn.textContent = em;
      btn.setAttribute("aria-label", "Choose flower " + em);
      btn.addEventListener("click", function () {
        selectedFlower = em;
        flowerPicker.querySelectorAll(".flower-choice").forEach(function (b) {
          b.classList.toggle("is-selected", b === btn);
        });
      });
      flowerPicker.appendChild(btn);
    });
  }

  function setSelectedFlower(em) {
    selectedFlower = em || NOTE_FLOWERS[0];
    if (!flowerPicker) return;
    flowerPicker.querySelectorAll(".flower-choice").forEach(function (b) {
      b.classList.toggle("is-selected", b.textContent === selectedFlower);
    });
  }

  function updateCharCount() {
    if (!charCount) return;
    const len = box.value.length;
    charCount.textContent = len === 1 ? "1 character" : len + " characters";
  }

  function resetComposer() {
    editingNoteId = null;
    box.value = "";
    if (saveBtn) saveBtn.textContent = "Save note";
    if (cancelEditBtn) cancelEditBtn.hidden = true;
    updateCharCount();
  }

  function refreshHistory() {
    const allNotes = getAllNotes();
    renderNotes(history, null, {
      showManagement: true,
      emptyText: "Nothing saved yet — write your first note above.",
      onEdit: function (note) {
        editingNoteId = note.id;
        box.value = note.text;
        setSelectedFlower(note.flower || NOTE_FLOWERS[0]);
        if (saveBtn) saveBtn.textContent = "Update note";
        if (cancelEditBtn) cancelEditBtn.hidden = false;
        updateCharCount();
        box.focus();
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      },
      onChange: function () {
        status.classList.remove("is-error");
        status.textContent = "Note removed.";
        refreshHistory();
      }
    });
    if (historyCount) {
      const localOnly = allNotes.filter(function (note) { return !isPublishedNote(note.id); }).length;
      const base = formatNoteCount(allNotes.length);
      historyCount.textContent = localOnly > 0
        ? base + " · " + localOnly + " waiting to publish"
        : base;
    }
    if (downloadBtn) downloadBtn.disabled = allNotes.length === 0;
  }

  if (cancelEditBtn) {
    cancelEditBtn.addEventListener("click", function () {
      resetComposer();
      status.textContent = "";
    });
  }

  updateCharCount();
  refreshHistory();

  box.addEventListener("input", updateCharCount);
  box.addEventListener("keydown", function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      form.requestSubmit();
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const text = box.value.trim();
    if (!text) {
      status.classList.add("is-error");
      status.textContent = "Write a note before saving.";
      box.focus();
      return;
    }

    if (editingNoteId !== null) {
      updateLocalNote(editingNoteId, text, selectedFlower);
      status.classList.remove("is-error");
      status.textContent = "Note updated!";
    } else {
      addNote(text, selectedFlower);
      status.classList.remove("is-error");
      status.textContent = "Saved to your drafts — download messages.js when ready to publish.";
    }

    resetComposer();
    refreshHistory();
  });

  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      downloadMessagesFile();
      status.classList.remove("is-error");
      status.textContent = "Downloaded messages.js as a backup.";
    });
  }

  const publishNotesBtn = document.getElementById("publish-notes-btn");
  const publishNotesStatus = document.getElementById("publish-notes-status");
  if (publishNotesBtn) {
    publishNotesBtn.addEventListener("click", async function () {
      if (!window.AngelPublisher) return;
      publishNotesBtn.disabled = true;
      const showMsg = function (msg, isErr) {
        if (publishNotesStatus) {
          publishNotesStatus.textContent = msg;
          publishNotesStatus.classList.toggle("is-error", Boolean(isErr));
        }
        status.textContent = msg;
        status.classList.toggle("is-error", Boolean(isErr));
      };
      showMsg("Publishing notes directly to GitHub...", false);
      try {
        await window.AngelPublisher.publishFile(
          "messages.js",
          buildMessagesFileContent(),
          "Update Angel's notes from Keeper's Desk"
        );
        showMsg("Published! Angel's live site will update in a moment — no terminal needed.", false);
      } catch (err) {
        showMsg(err.message, true);
      } finally {
        publishNotesBtn.disabled = false;
      }
    });
  }
}
