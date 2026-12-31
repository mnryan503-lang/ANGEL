/* ============================================================
   album-ui.js  -  old-school photo & video album + collage builder
   ------------------------------------------------------------
   - Home page (index.html): renders the velvet-bound album book,
     page flipping, collage layouts, photo corners, washi tape,
     film strip sprockets, and photo/video lightbox viewer.
   - Owner studio (write.html): drag-and-drop photo/video uploads,
     video path/URL helper, collage layout & frame picker, captions,
     reordering, draft deletion, and album.js export.
   ============================================================ */

(function () {
  const ALBUM_STORAGE_KEY = "angelAlbumPages";
  const STICKERS = ["🪻", "🌹", "🌷", "🌻", "🌼", "🌺", "🪷", "🌸", "💐", "💮"];

  /* ---------- Storage helpers ---------- */
  function getPublishedPages() {
    return typeof PUBLISHED_ALBUM_PAGES !== "undefined" && Array.isArray(PUBLISHED_ALBUM_PAGES)
      ? PUBLISHED_ALBUM_PAGES
      : [];
  }

  function getLocalPages() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ALBUM_STORAGE_KEY));
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveLocalPages(pages) {
    localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(pages));
  }

  function isPublishedPage(id) {
    return getPublishedPages().some(function (p) { return p.id === id; });
  }

  function getAllAlbumPages() {
    const all = [...getPublishedPages()];
    getLocalPages().forEach(function (page) {
      if (!all.some(function (p) { return p.id === page.id; })) {
        all.push(page);
      }
    });
    return all.sort(function (a, b) { return b.id - a.id; });
  }

  function formatAlbumDate(str) {
    if (!str) return "";
    const parsed = new Date(str + (str.length === 10 ? "T12:00:00" : ""));
    if (isNaN(parsed.getTime())) return str;
    return parsed.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function inferMediaType(src, explicitType) {
    if (explicitType === "video" || explicitType === "photo") return explicitType;
    if (typeof src === "string" && /^data:video\//i.test(src)) return "video";
    if (typeof src === "string" && /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(src)) return "video";
    return "photo";
  }

  function buildAlbumFileContent() {
    const header =
      "/* ============================================================\n" +
      "   album.js  -  published photo & video album pages for Angel.\n" +
      "   The Keeper's Desk (write.html) can publish a fresh copy of\n" +
      "   this file directly to GitHub (or download it as a backup).\n\n" +
      "   Each page supports:\n" +
      "     - layout: \"scatter\" | \"grid\" | \"trio\" | \"duo\" | \"filmstrip\"\n" +
      "     - frame:  \"polaroid\" | \"corners\" | \"tape\"\n" +
      "     - items:  array of { id, type: \"photo\" | \"video\", src, caption }\n" +
      "   ============================================================ */\n";

    return (
      header +
      "const PUBLISHED_ALBUM_PAGES = " +
      JSON.stringify(getAllAlbumPages(), null, 2) +
      ";\n"
    );
  }

  function downloadAlbumFile() {
    const content = buildAlbumFileContent();
    const blob = new Blob([content], { type: "text/javascript" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "album.js";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  /* ============================================================
     HOME PAGE: Interactive Old-School Photo & Video Album Book
     ============================================================ */
  const albumBook = document.getElementById("album-book");
  if (albumBook) {
    const titleEl = document.getElementById("album-page-title");
    const indicatorEl = document.getElementById("album-page-indicator");
    const dateEl = document.getElementById("album-spread-date");
    const noteEl = document.getElementById("album-spread-note");
    const stageEl = document.getElementById("collage-stage");
    const dotsEl = document.getElementById("album-page-dots");
    const prevBtn = document.getElementById("album-prev");
    const nextBtn = document.getElementById("album-next");
    const countPill = document.getElementById("album-count");
    const stickerTL = document.getElementById("album-sticker-tl");
    const stickerBR = document.getElementById("album-sticker-br");

    // Lightbox elements
    const lightbox = document.getElementById("lightbox-overlay");
    const lbMedia = document.getElementById("lightbox-media");
    const lbCaption = document.getElementById("lightbox-caption");
    const lbMeta = document.getElementById("lightbox-meta");
    const lbPrev = document.getElementById("lightbox-prev");
    const lbNext = document.getElementById("lightbox-next");
    const lbClose = document.getElementById("lightbox-close");

    let pages = getAllAlbumPages();
    let currentPageIdx = 0;
    let currentItemIdx = 0;

    function updateAlbumCount() {
      if (!countPill) return;
      const totalItems = pages.reduce(function (sum, p) {
        return sum + (Array.isArray(p.items) ? p.items.length : 0);
      }, 0);
      const pLabel = pages.length === 1 ? "1 page" : pages.length + " pages";
      const mLabel = totalItems === 1 ? "1 memory" : totalItems + " memories";
      countPill.textContent = pLabel + " · " + mLabel;
    }

    function renderDots() {
      if (!dotsEl) return;
      dotsEl.innerHTML = "";
      if (pages.length <= 1) return;
      pages.forEach(function (page, idx) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "album-dot" + (idx === currentPageIdx ? " is-active" : "");
        dot.setAttribute("aria-label", "Go to album page " + (idx + 1) + ": " + (page.title || "Untitled"));
        dot.addEventListener("click", function () {
          currentPageIdx = idx;
          renderCurrentPage();
        });
        dotsEl.appendChild(dot);
      });
    }

    function renderCurrentPage() {
      pages = getAllAlbumPages();
      updateAlbumCount();

      if (pages.length === 0) {
        titleEl.textContent = "Blank Pages Waiting";
        indicatorEl.textContent = "0 / 0";
        dateEl.textContent = "";
        noteEl.textContent = "Photos and videos added from the Keeper's Desk will appear here like a keepsake album.";
        stageEl.className = "collage-stage";
        stageEl.innerHTML = "";
        if (prevBtn) prevBtn.disabled = true;
        if (nextBtn) nextBtn.disabled = true;
        renderDots();
        return;
      }

      if (currentPageIdx >= pages.length) currentPageIdx = 0;
      if (currentPageIdx < 0) currentPageIdx = pages.length - 1;

      const page = pages[currentPageIdx];
      const items = Array.isArray(page.items) ? page.items : [];

      titleEl.textContent = page.title || "Untitled Page";
      indicatorEl.textContent = (currentPageIdx + 1) + " / " + pages.length;
      dateEl.textContent = formatAlbumDate(page.date);
      noteEl.textContent = page.note || "";
      if (stickerTL) stickerTL.textContent = page.stickerTL || "🪻";
      if (stickerBR) stickerBR.textContent = page.stickerBR || "🌹";

      if (prevBtn) prevBtn.disabled = pages.length < 2;
      if (nextBtn) nextBtn.disabled = pages.length < 2;

      const layout = page.layout || "scatter";
      const frame = page.frame || "polaroid";
      stageEl.className = "collage-stage layout-" + layout + " frame-" + frame;
      stageEl.innerHTML = "";

      if (items.length === 0) {
        const empty = document.createElement("p");
        empty.className = "hero-lead";
        empty.textContent = "No photos or videos on this page yet.";
        stageEl.appendChild(empty);
        renderDots();
        return;
      }

      items.forEach(function (item, idx) {
        const mediaType = inferMediaType(item.src, item.type);
        const figure = document.createElement("figure");
        figure.className = "photo-print";
        figure.setAttribute("role", "button");
        figure.setAttribute("tabindex", "0");
        figure.setAttribute("aria-label", (mediaType === "video" ? "Play video: " : "Open photo: ") + (item.caption || "Memory " + (idx + 1)));

        const wrap = document.createElement("div");
        wrap.className = "photo-print-img-wrap";

        if (mediaType === "video") {
          const vid = document.createElement("video");
          vid.src = item.src;
          vid.muted = true;
          vid.playsInline = true;
          vid.preload = "metadata";
          vid.style.width = "100%";
          vid.style.height = "100%";
          vid.style.objectFit = "cover";
          vid.style.display = "block";
          wrap.appendChild(vid);

          const badge = document.createElement("span");
          badge.className = "video-badge";
          badge.setAttribute("aria-hidden", "true");
          badge.textContent = "▶ Video";
          wrap.appendChild(badge);
        } else {
          const img = document.createElement("img");
          img.src = item.src;
          img.alt = item.caption || page.title || "Album memory";
          img.loading = "lazy";
          wrap.appendChild(img);
        }

        const cap = document.createElement("figcaption");
        cap.textContent = item.caption || "";

        figure.appendChild(wrap);
        figure.appendChild(cap);

        function openThis() {
          openLightbox(idx);
        }

        figure.addEventListener("click", openThis);
        figure.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openThis();
          }
        });

        stageEl.appendChild(figure);
      });

      renderDots();
    }

    function openLightbox(itemIdx) {
      const page = pages[currentPageIdx];
      if (!page || !Array.isArray(page.items) || !page.items[itemIdx] || !lightbox) return;
      currentItemIdx = itemIdx;
      const item = page.items[itemIdx];
      const mediaType = inferMediaType(item.src, item.type);

      lbMedia.innerHTML = "";
      if (mediaType === "video") {
        const vid = document.createElement("video");
        vid.src = item.src;
        vid.controls = true;
        vid.playsInline = true;
        vid.autoplay = true;
        vid.style.width = "100%";
        vid.style.maxHeight = "68vh";
        vid.style.background = "#1c1522";
        vid.style.borderRadius = "4px";
        vid.style.display = "block";
        lbMedia.appendChild(vid);
      } else {
        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.caption || page.title || "Album memory";
        lbMedia.appendChild(img);
      }

      lbCaption.textContent = item.caption || page.title || "";
      lbMeta.textContent = (page.title || "Album") + (page.date ? " · " + formatAlbumDate(page.date) : "") +
        " (" + (itemIdx + 1) + " of " + page.items.length + ")";

      const multi = page.items.length > 1;
      if (lbPrev) lbPrev.hidden = !multi;
      if (lbNext) lbNext.hidden = !multi;

      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      if (lbClose) lbClose.focus();
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      lbMedia.innerHTML = ""; // stop any playing video
    }

    function stepLightbox(delta) {
      const page = pages[currentPageIdx];
      if (!page || !Array.isArray(page.items) || page.items.length < 2) return;
      const nextIdx = (currentItemIdx + delta + page.items.length) % page.items.length;
      openLightbox(nextIdx);
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        currentPageIdx -= 1;
        renderCurrentPage();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        currentPageIdx += 1;
        renderCurrentPage();
      });
    }

    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { stepLightbox(-1); });
    if (lbNext) lbNext.addEventListener("click", function () { stepLightbox(1); });
    if (lightbox) {
      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener("keydown", function (e) {
        if (!lightbox.classList.contains("is-open")) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
      });
    }

    renderCurrentPage();
  }

  /* ============================================================
     OWNER STUDIO (write.html): Collage Page Builder & Manager
     ============================================================ */
  const albumForm = document.getElementById("album-form");
  if (albumForm) {
    const titleInput = document.getElementById("album-title-input");
    const dateInput = document.getElementById("album-date-input");
    const noteInput = document.getElementById("album-note-input");
    const layoutSelect = document.getElementById("album-layout-select");
    const frameSelect = document.getElementById("album-frame-select");
    const dropzone = document.getElementById("album-dropzone");
    const fileInput = document.getElementById("album-file-input");
    const videoUrlInput = document.getElementById("video-url-input");
    const videoCaptionInput = document.getElementById("video-caption-input");
    const addVideoUrlBtn = document.getElementById("add-video-url-btn");
    const draftList = document.getElementById("draft-photos-list");
    const albumStatus = document.getElementById("album-status");
    const savedAlbumList = document.getElementById("studio-album-list");
    const albumDownloadBtn = document.getElementById("download-album-btn");

    let draftItems = [];

    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }

    function setAlbumStatus(msg, isError) {
      if (!albumStatus) return;
      albumStatus.textContent = msg;
      albumStatus.classList.toggle("is-error", Boolean(isError));
    }

    function compressImageToDataURL(file, maxDim, quality) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = function (ev) {
          const img = new Image();
          img.onerror = reject;
          img.onload = function () {
            let w = img.width;
            let h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", quality));
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function readFileAsDataURL(file) {
      return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = function (ev) { resolve(ev.target.result); };
        reader.readAsDataURL(file);
      });
    }

    async function handleFiles(fileList) {
      const files = Array.from(fileList || []);
      if (files.length === 0) return;
      setAlbumStatus("Preparing " + files.length + " file(s)...", false);

      let added = 0;
      let skipped = 0;

      for (const file of files) {
        try {
          if (file.type.startsWith("image/")) {
            const dataUrl = await compressImageToDataURL(file, 1100, 0.8);
            draftItems.push({
              id: "m-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
              type: "photo",
              src: dataUrl,
              caption: ""
            });
            added += 1;
          } else if (file.type.startsWith("video/")) {
            if (file.size > 3.5 * 1024 * 1024) {
              skipped += 1;
              continue;
            }
            const dataUrl = await readFileAsDataURL(file);
            draftItems.push({
              id: "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
              type: "video",
              src: dataUrl,
              caption: ""
            });
            added += 1;
          }
        } catch (err) {
          skipped += 1;
        }
      }

      renderDraftItems();
      if (skipped > 0) {
        setAlbumStatus(
          "Added " + added + " item(s). Skipped " + skipped +
          " large video(s) — for videos over 3.5 MB, put them in your assets/ folder and paste the path below.",
          true
        );
      } else {
        setAlbumStatus("Added " + added + " memory item(s) to this collage.", false);
      }
    }

    function renderDraftItems() {
      if (!draftList) return;
      draftList.innerHTML = "";
      draftItems.forEach(function (item, idx) {
        const box = document.createElement("div");
        box.className = "draft-photo-item";

        if (item.type === "video") {
          const vid = document.createElement("video");
          vid.src = item.src;
          vid.muted = true;
          vid.controls = true;
          vid.playsInline = true;
          vid.style.width = "100%";
          vid.style.aspectRatio = "4 / 3";
          vid.style.objectFit = "cover";
          vid.style.borderRadius = "6px";
          box.appendChild(vid);
        } else {
          const img = document.createElement("img");
          img.src = item.src;
          img.alt = "Draft photo " + (idx + 1);
          box.appendChild(img);
        }

        const capInput = document.createElement("input");
        capInput.type = "text";
        capInput.placeholder = "Write a caption...";
        capInput.value = item.caption || "";
        capInput.addEventListener("input", function () {
          draftItems[idx].caption = capInput.value;
        });

        const controls = document.createElement("div");
        controls.className = "draft-photo-controls";

        const moveLeft = document.createElement("button");
        moveLeft.type = "button";
        moveLeft.className = "note-action-btn";
        moveLeft.textContent = "←";
        moveLeft.disabled = idx === 0;
        moveLeft.setAttribute("aria-label", "Move earlier");
        moveLeft.addEventListener("click", function () {
          const tmp = draftItems[idx - 1];
          draftItems[idx - 1] = draftItems[idx];
          draftItems[idx] = tmp;
          renderDraftItems();
        });

        const moveRight = document.createElement("button");
        moveRight.type = "button";
        moveRight.className = "note-action-btn";
        moveRight.textContent = "→";
        moveRight.disabled = idx === draftItems.length - 1;
        moveRight.setAttribute("aria-label", "Move later");
        moveRight.addEventListener("click", function () {
          const tmp = draftItems[idx + 1];
          draftItems[idx + 1] = draftItems[idx];
          draftItems[idx] = tmp;
          renderDraftItems();
        });

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "note-action-btn is-danger";
        removeBtn.textContent = "Remove";
        removeBtn.addEventListener("click", function () {
          draftItems.splice(idx, 1);
          renderDraftItems();
        });

        controls.appendChild(moveLeft);
        controls.appendChild(moveRight);
        controls.appendChild(removeBtn);

        box.appendChild(capInput);
        box.appendChild(controls);
        draftList.appendChild(box);
      });
    }

    function renderSavedAlbumList() {
      if (!savedAlbumList) return;
      const all = getAllAlbumPages();
      savedAlbumList.innerHTML = "";

      all.forEach(function (page) {
        const published = isPublishedPage(page.id);
        const card = document.createElement("div");
        card.className = "studio-album-card";

        const top = document.createElement("div");
        top.className = "note-header";
        top.style.marginBottom = "0";

        const title = document.createElement("strong");
        title.textContent = page.title || "Untitled Page";

        const badge = document.createElement("span");
        badge.className = "note-badge" + (published ? " is-published" : "");
        badge.textContent = published ? "Published" : "This browser";

        top.appendChild(title);
        top.appendChild(badge);
        card.appendChild(top);

        const meta = document.createElement("div");
        meta.className = "form-hint";
        const count = Array.isArray(page.items) ? page.items.length : 0;
        meta.textContent = (page.date ? formatAlbumDate(page.date) + " · " : "") +
          count + (count === 1 ? " memory" : " memories") + " · " + (page.layout || "scatter") + " / " + (page.frame || "polaroid");
        card.appendChild(meta);

        if (Array.isArray(page.items) && page.items.length > 0) {
          const thumbs = document.createElement("div");
          thumbs.className = "studio-album-thumb-row";
          page.items.slice(0, 3).forEach(function (it) {
            if (inferMediaType(it.src, it.type) === "video") {
              const v = document.createElement("video");
              v.src = it.src;
              v.muted = true;
              v.style.width = "100%";
              v.style.aspectRatio = "4 / 3";
              v.style.objectFit = "cover";
              v.style.borderRadius = "6px";
              thumbs.appendChild(v);
            } else {
              const im = document.createElement("img");
              im.src = it.src;
              im.alt = it.caption || "Preview";
              thumbs.appendChild(im);
            }
          });
          card.appendChild(thumbs);
        }

        if (!published) {
          const del = document.createElement("button");
          del.type = "button";
          del.className = "note-action-btn is-danger";
          del.style.alignSelf = "flex-start";
          del.textContent = "Delete draft page";
          let armed = false;
          let t = null;
          del.addEventListener("click", function () {
            if (!armed) {
              armed = true;
              del.textContent = "Tap again to delete";
              del.classList.add("is-confirm");
              t = setTimeout(function () {
                armed = false;
                del.textContent = "Delete draft page";
                del.classList.remove("is-confirm");
              }, 3500);
              return;
            }
            clearTimeout(t);
            const remaining = getLocalPages().filter(function (p) { return p.id !== page.id; });
            saveLocalPages(remaining);
            renderSavedAlbumList();
            setAlbumStatus("Draft album page deleted.", false);
          });
          card.appendChild(del);
        }

        savedAlbumList.appendChild(card);
      });
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener("click", function () { fileInput.click(); });
      dropzone.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          fileInput.click();
        }
      });
      fileInput.addEventListener("change", function () {
        handleFiles(fileInput.files);
        fileInput.value = "";
      });
      dropzone.addEventListener("dragover", function (e) {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
      dropzone.addEventListener("dragleave", function () {
        dropzone.classList.remove("is-dragover");
      });
      dropzone.addEventListener("drop", function (e) {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
        handleFiles(e.dataTransfer.files);
      });
    }

    if (addVideoUrlBtn && videoUrlInput) {
      addVideoUrlBtn.addEventListener("click", function () {
        const src = videoUrlInput.value.trim();
        if (!src) {
          setAlbumStatus("Paste a video file path or URL first (e.g. assets/clip.mp4).", true);
          videoUrlInput.focus();
          return;
        }
        draftItems.push({
          id: "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          type: "video",
          src: src,
          caption: videoCaptionInput ? videoCaptionInput.value.trim() : ""
        });
        videoUrlInput.value = "";
        if (videoCaptionInput) videoCaptionInput.value = "";
        renderDraftItems();
        setAlbumStatus("Video added to this collage page.", false);
      });
    }

    albumForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (draftItems.length === 0) {
        setAlbumStatus("Add at least one photo or video before saving this page.", true);
        return;
      }

      const title = titleInput.value.trim() || "Untitled Memory";
      const page = {
        id: Date.now(),
        title: title,
        date: dateInput.value || new Date().toISOString().slice(0, 10),
        note: noteInput.value.trim(),
        layout: layoutSelect.value || "scatter",
        frame: frameSelect.value || "polaroid",
        stickerTL: STICKERS[Math.floor(Math.random() * STICKERS.length)],
        stickerBR: STICKERS[Math.floor(Math.random() * STICKERS.length)],
        items: draftItems.slice()
      };

      try {
        const local = getLocalPages();
        local.push(page);
        saveLocalPages(local);
      } catch (err) {
        setAlbumStatus(
          "Browser storage is full — try fewer/smaller uploads, or reference larger videos by path in assets/.",
          true
        );
        return;
      }

      titleInput.value = "";
      noteInput.value = "";
      draftItems = [];
      renderDraftItems();
      renderSavedAlbumList();
      setAlbumStatus("Saved \"" + title + "\" to your album! Download album.js to publish it.", false);
    });

    if (albumDownloadBtn) {
      albumDownloadBtn.addEventListener("click", function () {
        downloadAlbumFile();
        setAlbumStatus("Downloaded album.js as a backup.", false);
      });
    }

    const publishAlbumBtn = document.getElementById("publish-album-btn");
    const publishAlbumStatus = document.getElementById("publish-album-status");
    if (publishAlbumBtn) {
      publishAlbumBtn.addEventListener("click", async function () {
        if (!window.AngelPublisher) return;
        publishAlbumBtn.disabled = true;
        const showMsg = function (msg, isErr) {
          if (publishAlbumStatus) {
            publishAlbumStatus.textContent = msg;
            publishAlbumStatus.classList.toggle("is-error", Boolean(isErr));
          }
          setAlbumStatus(msg, isErr);
        };
        showMsg("Publishing album pages directly to GitHub...", false);
        try {
          await window.AngelPublisher.publishFile(
            "album.js",
            buildAlbumFileContent(),
            "Update Angel's photo & video album from Keeper's Desk"
          );
          showMsg("Published! Your new album pages are live on GitHub — no terminal needed.", false);
        } catch (err) {
          showMsg(err.message, true);
        } finally {
          publishAlbumBtn.disabled = false;
        }
      });
    }

    renderSavedAlbumList();
  }
})();
