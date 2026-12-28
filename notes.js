/* ============================================================
   notes.js  -  save love notes and show them
   ------------------------------------------------------------
   HOW IT WORKS
   - Notes are kept in "localStorage": a small storage space
     inside YOUR browser. It survives refreshing and closing.
   - Each note is an object:  { id, text, date }
   - Notes are never replaced: a new note is ADDED to the list.
   ============================================================ */

const STORAGE_KEY = "angelNotes";
const NOTE_FLOWERS = ["🌸", "🌼", "🌷", "🌺", "🌻", "💮"];

/* ---------- Read and save ---------- */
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

function addNote(text) {
  const notes = getLocalNotes();
  notes.push({
    id: Date.now(),                 // a unique number from the clock
    text: text,
    date: new Date().toISOString()  // when it was written
  });
  saveLocalNotes(notes);
}

function deleteLocalNote(id) {
  const remaining = getLocalNotes().filter(function (note) {
    return note.id !== id;
  });
  saveLocalNotes(remaining);
}

/* ---------- Put saved + published notes together ---------- */
function getAllNotes() {
  const published = getPublishedNotes();
  const all = [...published];

  // add local notes that are not already published (same id)
  getLocalNotes().forEach(function (note) {
    if (!all.some(function (n) { return n.id === note.id; })) {
      all.push(note);
    }
  });

  // newest first
  return all.sort(function (a, b) { return b.id - a.id; });
}

function isPublishedNote(id) {
  return getPublishedNotes().some(function (note) {
    return note.id === id;
  });
}

/* ---------- Helpers ---------- */
function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric"
  });
}

function formatNoteCount(count) {
  if (count === 0) return "No notes saved yet";
  if (count === 1) return "1 note saved";
  return count + " notes saved";
}

function pickFlower(index) {
  return NOTE_FLOWERS[index % NOTE_FLOWERS.length];
}

/* ---------- Show notes on the page ---------- */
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
    emoji.textContent = "💌";

    const message = document.createElement("p");
    message.className = "notes-empty";
    message.textContent = opts.emptyText || "No notes yet. The first one is coming soon 💌";

    empty.appendChild(emoji);
    empty.appendChild(message);

    if (opts.showWriteCta) {
      const cta = document.createElement("a");
      cta.className = "btn";
      cta.href = "write.html";
      cta.textContent = "Write the first note ✨";
      empty.appendChild(cta);
    }

    container.appendChild(empty);
    return;
  }

  notes.forEach(function (note, index) {
    const published = isPublishedNote(note.id);
    const card = document.createElement("article");
    card.className = "note";
    card.style.animationDelay = Math.min(index * 0.06, 0.45) + "s";

    const header = document.createElement("div");
    header.className = "note-header";

    const flower = document.createElement("span");
    flower.className = "note-flower";
    flower.setAttribute("aria-hidden", "true");
    flower.textContent = pickFlower(index);
    header.appendChild(flower);

    if (opts.showManagement) {
      const badge = document.createElement("span");
      badge.className = published ? "note-badge is-published" : "note-badge";
      badge.textContent = published ? "Published" : "This browser";
      header.appendChild(badge);
    }

    const p = document.createElement("p");
    p.textContent = note.text;       // textContent keeps things safe

    const footer = document.createElement("div");
    footer.className = "note-footer";

    const date = document.createElement("small");
    date.textContent = formatDate(note.date);
    footer.appendChild(date);

    if (opts.showManagement && !published) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "note-delete-btn";
      delBtn.textContent = "Delete";
      delBtn.setAttribute("aria-label", "Delete this local note");

      let armed = false;
      let timer = null;

      delBtn.addEventListener("click", function () {
        if (!armed) {
          armed = true;
          delBtn.textContent = "Tap again";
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

      footer.appendChild(delBtn);
    }

    card.appendChild(header);
    card.appendChild(p);
    card.appendChild(footer);
    container.appendChild(card);
  });
}

/* ---------- Download notes as messages.js ---------- */
function downloadMessagesFile() {
  const header =
    "/* ============================================================\n" +
    "   messages.js  -  the notes that are PUBLISHED for Angel to see.\n" +
    "   write.html can create a fresh copy of this file for you\n" +
    "   (the \"Download messages.js\" button). Replace this file with it.\n" +
    "   ============================================================ */\n";

  const content =
    header +
    "const PUBLISHED_MESSAGES = " +
    JSON.stringify(getAllNotes().reverse(), null, 2) +
    ";\n";

  const blob = new Blob([content], { type: "text/javascript" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "messages.js";
  link.click();
  URL.revokeObjectURL(link.href);
}

/* ---------- Home page wiring ---------- */
const homeList = document.getElementById("notes-list");
if (homeList) {
  const countEl = document.getElementById("notes-count");
  const surpriseBtn = document.getElementById("surprise-btn");
  const overlay = document.getElementById("spotlight-overlay");
  const spotlightFlower = document.getElementById("spotlight-flower");
  const spotlightText = document.getElementById("spotlight-text");
  const spotlightDate = document.getElementById("spotlight-date");
  const spotlightAnother = document.getElementById("spotlight-another");
  const spotlightClose = document.getElementById("spotlight-close");
  let lastNoteId = null;

  function refreshHome() {
    const allNotes = getAllNotes();
    renderNotes(homeList, null, {
      showWriteCta: true,
      emptyText: "No notes yet. The first one is coming soon 💌"
    });
    if (countEl) {
      countEl.textContent = formatNoteCount(allNotes.length);
    }
    if (surpriseBtn) {
      surpriseBtn.hidden = allNotes.length === 0;
    }
    if (spotlightAnother) {
      spotlightAnother.hidden = allNotes.length < 2;
    }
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

    spotlightFlower.textContent = pickFlower(Math.floor(Math.random() * NOTE_FLOWERS.length));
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

  if (surpriseBtn) {
    surpriseBtn.addEventListener("click", showRandomNote);
  }
  if (spotlightAnother) {
    spotlightAnother.addEventListener("click", showRandomNote);
  }
  if (spotlightClose) {
    spotlightClose.addEventListener("click", closeSpotlight);
  }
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

/* ---------- Write page wiring ---------- */
const form = document.getElementById("note-form");
if (form) {
  const box = document.getElementById("note-text");
  const status = document.getElementById("note-status");
  const history = document.getElementById("history");
  const historyCount = document.getElementById("history-count");
  const charCount = document.getElementById("char-count");
  const downloadBtn = document.getElementById("download-btn");

  function updateCharCount() {
    if (!charCount) return;
    const len = box.value.length;
    charCount.textContent = len === 1 ? "1 character" : len + " characters";
  }

  function refreshHistory() {
    const allNotes = getAllNotes();
    renderNotes(history, null, {
      showManagement: true,
      emptyText: "Nothing saved yet — write your first sweet note above 🌷",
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
        ? base + " · " + localOnly + " waiting to export"
        : base;
    }
    if (downloadBtn) {
      downloadBtn.disabled = allNotes.length === 0;
      downloadBtn.style.opacity = allNotes.length === 0 ? "0.65" : "";
    }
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
    event.preventDefault();            // stop the page reloading
    const text = box.value.trim();
    if (text === "") {
      status.classList.add("is-error");
      status.textContent = "Write something first 💛";
      box.focus();
      return;
    }
    addNote(text);
    box.value = "";                    // clear the box
    updateCharCount();
    status.classList.remove("is-error");
    status.textContent = "Saved! ✨";
    refreshHistory();
  });

  downloadBtn.addEventListener("click", function () {
    downloadMessagesFile();
    status.classList.remove("is-error");
    status.textContent = "Downloaded messages.js — ready to share 🌈";
  });
}
