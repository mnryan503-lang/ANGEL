/* ============================================================
   publish.js  -  zero-terminal publishing from Keeper's Desk
   ------------------------------------------------------------
   Lets ONLY the repository owner publish updated messages.js
   and album.js directly to GitHub from write.html.
   The Personal Access Token is stored solely in this browser's
   localStorage and is never saved to the repository.
   ============================================================ */

(function () {
  const GH_CONFIG_KEY = "angelGitHubConfig";
  const DEFAULT_REPO = "mnryan503-lang/ANGEL";
  const DEFAULT_BRANCH = "main";

  function getConfig() {
    try {
      const parsed = JSON.parse(localStorage.getItem(GH_CONFIG_KEY)) || {};
      return {
        repo: (parsed.repo || DEFAULT_REPO).trim(),
        branch: (parsed.branch || DEFAULT_BRANCH).trim(),
        token: (parsed.token || "").trim()
      };
    } catch (e) {
      return { repo: DEFAULT_REPO, branch: DEFAULT_BRANCH, token: "" };
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(
      GH_CONFIG_KEY,
      JSON.stringify({
        repo: (cfg.repo || DEFAULT_REPO).trim(),
        branch: (cfg.branch || DEFAULT_BRANCH).trim(),
        token: (cfg.token || "").trim()
      })
    );
  }

  function clearToken() {
    const cfg = getConfig();
    cfg.token = "";
    saveConfig(cfg);
  }

  function hasToken() {
    return Boolean(getConfig().token);
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function parseRepo(repo) {
    const clean = (repo || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/|\/$/g, "");
    const parts = clean.split("/");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error("Repository must look like owner/repo (for example: mnryan503-lang/ANGEL).");
    }
    return { owner: parts[0], name: parts[1], full: parts[0] + "/" + parts[1] };
  }

  async function ghRequest(url, options, token) {
    const headers = Object.assign(
      {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      },
      options && options.headers ? options.headers : {}
    );
    if (token) {
      headers.Authorization = "Bearer " + token;
    }
    const res = await fetch(url, Object.assign({}, options, { headers: headers }));
    return res;
  }

  async function testConnection() {
    const cfg = getConfig();
    if (!cfg.token) {
      throw new Error("Add your GitHub token first in Settings & Publish.");
    }
    const repo = parseRepo(cfg.repo);
    const res = await ghRequest("https://api.github.com/repos/" + repo.full, { method: "GET" }, cfg.token);
    if (res.status === 401) {
      throw new Error("Token rejected (401). Double-check that it was copied correctly and hasn't expired.");
    }
    if (res.status === 404) {
      throw new Error("Repository not found or token doesn't have access to " + repo.full + ".");
    }
    if (!res.ok) {
      throw new Error("GitHub check failed (HTTP " + res.status + ").");
    }
    const data = await res.json();
    const canPush = Boolean(data.permissions && data.permissions.push);
    return {
      repo: data.full_name,
      branch: cfg.branch,
      canPush: canPush
    };
  }

  async function publishFile(filePath, content, commitMessage) {
    const cfg = getConfig();
    if (!cfg.token) {
      throw new Error("Connect your GitHub token in Settings & Publish to publish directly without the terminal.");
    }
    const repo = parseRepo(cfg.repo);
    const apiBase =
      "https://api.github.com/repos/" + repo.full + "/contents/" + encodeURIComponent(filePath).replace(/%2F/g, "/");

    // 1. Fetch existing SHA so GitHub updates instead of rejecting
    let existingSha = null;
    const getRes = await ghRequest(apiBase + "?ref=" + encodeURIComponent(cfg.branch), { method: "GET" }, cfg.token);
    if (getRes.ok) {
      const existing = await getRes.json();
      existingSha = existing.sha || null;
    } else if (getRes.status === 401) {
      throw new Error("Token rejected (401). Please update your GitHub token in Settings & Publish.");
    } else if (getRes.status !== 404) {
      throw new Error("Could not read current " + filePath + " (HTTP " + getRes.status + ").");
    }

    // 2. Commit updated file directly on GitHub
    const payload = {
      message: commitMessage || ("Update " + filePath + " from Keeper's Desk"),
      content: utf8ToBase64(content),
      branch: cfg.branch
    };
    if (existingSha) payload.sha = existingSha;

    const putRes = await ghRequest(
      apiBase,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      },
      cfg.token
    );

    if (putRes.status === 401) {
      throw new Error("Token rejected (401). Please reconnect your GitHub token.");
    }
    if (putRes.status === 403) {
      throw new Error("Permission denied (403). Make sure your token has Contents: Read and write permission.");
    }
    if (!putRes.ok) {
      const errBody = await putRes.json().catch(function () { return {}; });
      throw new Error(errBody.message || ("Publish failed (HTTP " + putRes.status + ")."));
    }

    return await putRes.json();
  }

  /* ---------- Expose cleanly on window ---------- */
  window.AngelPublisher = {
    getConfig: getConfig,
    saveConfig: saveConfig,
    clearToken: clearToken,
    hasToken: hasToken,
    testConnection: testConnection,
    publishFile: publishFile
  };

  /* ---------- Wire Settings UI inside write.html ---------- */
  const ghForm = document.getElementById("github-config-form");
  if (!ghForm) return;

  const repoInput = document.getElementById("gh-repo-input");
  const branchInput = document.getElementById("gh-branch-input");
  const tokenInput = document.getElementById("gh-token-input");
  const statusEl = document.getElementById("gh-status");
  const testBtn = document.getElementById("gh-test-btn");
  const clearBtn = document.getElementById("gh-clear-btn");

  function setGhStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.toggle("is-error", Boolean(isError));
  }

  function hydrateInputs() {
    const cfg = getConfig();
    if (repoInput) repoInput.value = cfg.repo;
    if (branchInput) branchInput.value = cfg.branch;
    if (tokenInput) tokenInput.value = cfg.token;
    if (cfg.token) {
      setGhStatus("GitHub token saved in this browser. One-click publishing is ready.", false);
    } else {
      setGhStatus("Not connected yet — add a fine-grained token to publish without the terminal.", false);
    }
  }

  function notifyPublishButtons() {
    const event = new CustomEvent("angel:github-config-updated");
    window.dispatchEvent(event);
  }

  ghForm.addEventListener("submit", function (e) {
    e.preventDefault();
    try {
      const repo = parseRepo(repoInput.value);
      saveConfig({
        repo: repo.full,
        branch: (branchInput.value || DEFAULT_BRANCH).trim(),
        token: (tokenInput.value || "").trim()
      });
      setGhStatus(
        hasToken()
          ? "Saved! You can now publish notes and album pages straight from the browser."
          : "Repository saved. Paste a GitHub token to enable direct publishing.",
        false
      );
      notifyPublishButtons();
    } catch (err) {
      setGhStatus(err.message, true);
    }
  });

  if (testBtn) {
    testBtn.addEventListener("click", async function () {
      testBtn.disabled = true;
      setGhStatus("Checking connection with GitHub...", false);
      try {
        const result = await testConnection();
        if (result.canPush) {
          setGhStatus("Connected to " + result.repo + " (" + result.branch + ") — ready to publish!", false);
        } else {
          setGhStatus("Connected to " + result.repo + ", but this token does not have write access. Enable Contents: Read and write.", true);
        }
      } catch (err) {
        setGhStatus(err.message, true);
      } finally {
        testBtn.disabled = false;
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      clearToken();
      if (tokenInput) tokenInput.value = "";
      setGhStatus("Token removed from this browser.", false);
      notifyPublishButtons();
    });
  }

  hydrateInputs();
})();
