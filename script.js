const PORTALS = {
  "VGT-FNZ-4798": {
    name: "Fonzi",
    welcome: "Welcome, Fonzi",
    profileLabel: "My Personnel Profile",
  },
  "VGT-SHN-2108": {
    name: "Shu",
    welcome: "Welcome, Shu",
    profileLabel: "Subject's Personnel Profile",
  },
};

const SUPPORT_ADDRESS = "vought.international.tm@gmail.com";
const SHU_EASTER_EGG_ADDRESS = "tranthidiemmy6.13.thd.q12@gmail.com";

const SESSION_KEY = "voughtVaultSession";
const PROGRESS_KEY_PREFIX = "voughtVaultProgress:";
const MISSION3_GLOBAL_KEY = "voughtMission3GlobalProgress_v2";
const MISSION4_ID = "mission-open-secret-note";
const FONZI_CODE = "VGT-FNZ-4798";
const SUBJECT_CODE = "VGT-SHN-2108";
const PROTECTED_VAULT_PASSWORD = "12084798";
const DOCUMENT_DB_NAME = "voughtVaultDocuments";
const DOCUMENT_DB_STORE = "files";
const SHU_INBOX_KEY = "voughtShuInboxMessages_v1";
const SECRET_NOTE_DISPLAY_NAME = "--. ..- .. / .- -. .... / -.. --- / -.. .- -. --. / --. .... . -";
// Forward slashes are not valid in file names on common desktop operating systems.
// Use a visually similar division slash in the actual downloaded filename.
const SECRET_NOTE_DOWNLOAD_NAME = "--. ..- .. ∕ .- -. .... ∕ -.. --- ∕ -.. .- -. --. ∕ --. .... . -.pdf";

const APP = {
  activeCode: null,
  portal: PORTALS["VGT-FNZ-4798"],
  currentView: "home",
  selectedDocument: null,
  recentlyOpened: [],
  supportView: "inbox",
  supportSent: [],
  supportReplies: [],
  supportSelectedSubject: null,
  supportRecipient: "",
  achievements: [],
  welcomeTypingTimer: null,
  welcomeEraseTimer: null,
  welcomeEraseDelay: null,
  bootExitTimer: null,
  missions: [],
  completedMissions: [],
  missionUnread: false,
  pendingReplies: [],
  pendingMissions: [],
  subjectFileReleased: false,
  subjectFileOpened: false,
  openDocumentId: null,
  userDocuments: [],
  readReceivedMessageIds: [],
  documentSubview: "list",
  documentMenuOpen: false,
  editingDocumentId: null,
  draftCoverId: null,
  editorRange: null,
  vaultUnlocked: false,
  secretNotePreviewUrl: null,
  blobUrls: new Map(),
};

const screens = {
  boot: document.getElementById("boot-screen"),
  security: document.getElementById("security-screen"),
  welcome: document.getElementById("welcome-screen"),
  main: document.getElementById("main-screen"),
};

const securityForm = document.getElementById("security-form");
const securityInput = document.getElementById("security-code");
const securityStatus = document.getElementById("security-status");
const welcomeCopy = document.getElementById("welcome-copy");
const welcomeCursor = document.getElementById("welcome-cursor");
const pageContent = document.getElementById("page-content");
const menuButton = document.getElementById("menu-button");
const logoutButton = document.getElementById("logout-button");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const documentModal = document.getElementById("document-modal");
const documentClose = document.getElementById("document-close");
const toastContainer = document.getElementById("toast-container");

pageContent.addEventListener("click", (event) => {
  if (!APP.documentMenuOpen) return;
  if (event.target.closest(".document-section-heading, .document-quick-menu")) return;
  pageContent.querySelector(".document-quick-menu")?.remove();
  APP.documentMenuOpen = false;
  const trigger = pageContent.querySelector(".document-plus-button");
  trigger?.setAttribute("aria-expanded", "false");
  trigger?.classList.remove("is-open");
});

const allNavigationButtons = () => [...document.querySelectorAll("[data-view]")];

function showScreen(screen) {
  Object.values(screens).forEach((item) => item.classList.add("is-hidden"));
  screen.classList.remove("is-hidden");
}

function beginSecurity() {
  clearWelcomeTimers();
  clearTimeout(APP.bootExitTimer);
  screens.boot.classList.remove("is-leaving");
  securityStatus.textContent = "";
  securityStatus.className = "security-status";
  securityInput.value = "";
  showScreen(screens.security);
  window.setTimeout(() => securityInput.focus(), 100);
}

function startBootSequence() {
  clearTimeout(APP.bootExitTimer);
  APP.bootExitTimer = window.setTimeout(() => {
    screens.boot.classList.add("is-leaving");
    window.setTimeout(beginSecurity, 1250);
  }, 4600);
}

function clearWelcomeTimers() {
  window.clearInterval(APP.welcomeTypingTimer);
  window.clearInterval(APP.welcomeEraseTimer);
  window.clearTimeout(APP.welcomeEraseDelay);
}

function typeWelcome() {
  clearWelcomeTimers();
  showScreen(screens.welcome);

  const target = APP.portal.welcome;
  let index = 0;
  welcomeCopy.textContent = "";
  welcomeCursor.style.visibility = "visible";
  welcomeCursor.classList.add("is-blinking");

  APP.welcomeTypingTimer = window.setInterval(() => {
    welcomeCopy.textContent = target.slice(0, index + 1);
    index += 1;

    if (index >= target.length) {
      window.clearInterval(APP.welcomeTypingTimer);
      APP.welcomeEraseDelay = window.setTimeout(() => eraseWelcome(target), 5000);
    }
  }, 92);
}

function eraseWelcome(target) {
  window.clearInterval(APP.welcomeEraseTimer);
  welcomeCursor.classList.remove("is-blinking");
  let index = target.length;

  APP.welcomeEraseTimer = window.setInterval(() => {
    index -= 1;
    welcomeCopy.textContent = target.slice(0, index);

    if (index <= 0) {
      window.clearInterval(APP.welcomeEraseTimer);
      welcomeCursor.style.visibility = "hidden";
      window.setTimeout(openMainScreen, 450);
    }
  }, 120);
}

function openMainScreen() {
  showScreen(screens.main);
  toggleSidebar(false);
  renderView(APP.currentView);
}

function setActiveNavigation(view) {
  document.querySelectorAll(".topnav-link, .sidebar-link").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === view);
  });
}

function profileId() {
  return APP.portal.name === "Fonzi" ? "personnel" : "subject";
}

function profileTitle() {
  return APP.portal.profileLabel;
}

function syncPortalNavigation() {
  const isShu = APP.portal?.name === "Shu";
  document.querySelectorAll('[data-view="mission"]').forEach((button) => {
    button.hidden = isShu;
  });
  if (isShu) {
    APP.missions = [];
    APP.completedMissions = [];
    APP.pendingMissions = [];
    APP.missionUnread = false;
    document.querySelectorAll(".mission-notification-dot").forEach((dot) => dot.classList.remove("is-visible"));
  }
}

let documentDbPromise;
function openDocumentDb() {
  if (documentDbPromise) return documentDbPromise;
  documentDbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("This browser does not support local document storage."));
      return;
    }
    const request = indexedDB.open(DOCUMENT_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DOCUMENT_DB_STORE)) db.createObjectStore(DOCUMENT_DB_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open document storage."));
  });
  return documentDbPromise;
}

function makeLocalId(prefix = "file") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

async function storeDocumentFile(file) {
  const db = await openDocumentDb();
  const id = makeLocalId("asset");
  await new Promise((resolve, reject) => {
    const tx = db.transaction(DOCUMENT_DB_STORE, "readwrite");
    tx.objectStore(DOCUMENT_DB_STORE).put({ id, name: file.name || "Uploaded file", type: file.type || "application/octet-stream", blob: file, size: file.size, createdAt: Date.now() });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error("Could not save the uploaded file."));
    tx.onabort = () => reject(tx.error || new Error("The file upload was cancelled."));
  });
  return id;
}

async function getDocumentFile(id) {
  if (!id) return null;
  const db = await openDocumentDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(DOCUMENT_DB_STORE, "readonly").objectStore(DOCUMENT_DB_STORE).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("Could not read the stored file."));
  });
}

async function getDocumentBlobUrl(id) {
  if (APP.blobUrls.has(id)) return APP.blobUrls.get(id);
  const stored = await getDocumentFile(id);
  if (!stored?.blob) return null;
  const url = URL.createObjectURL(stored.blob);
  APP.blobUrls.set(id, url);
  return url;
}

async function hydrateDocumentMedia(root = pageContent) {
  if (!root) return;
  const nodes = [...root.querySelectorAll("[data-vought-blob]")];
  await Promise.all(nodes.map(async (node) => {
    const id = node.dataset.voughtBlob;
    try {
      const url = await getDocumentBlobUrl(id);
      if (!url || !node.isConnected) return;
      if (node.tagName === "IMG") node.src = url;
      else if (node.tagName === "A") {
        node.href = url;
        node.download = node.dataset.voughtName || "download";
        node.target = "_blank";
        node.rel = "noopener";
      }
    } catch (error) {
      console.warn("Unable to load a saved document attachment:", error);
    }
  }));
}

function sanitizeDocumentHtml(html) {
  const parsed = new DOMParser().parseFromString(`<div>${String(html || "")}</div>`, "text/html");
  const root = parsed.body.firstElementChild;
  root.querySelectorAll("script,style,iframe,object,embed,form,input,button,textarea,video,audio,link,meta").forEach((node) => node.remove());
  root.querySelectorAll("*").forEach((node) => {
    [...node.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();
      if (name.startsWith("on") || ((name === "href" || name === "src") && value.startsWith("javascript:"))) node.removeAttribute(attribute.name);
    });
    if (node.hasAttribute("data-vought-blob")) {
      node.removeAttribute("src");
      node.removeAttribute("href");
    }
  });
  return root.innerHTML;
}

function userDocumentById(id) {
  return APP.userDocuments.find((item) => item.id === id) || null;
}

function userDocumentTitle(id) {
  return userDocumentById(id)?.title || "Untitled Document";
}

function userDocumentCardMarkup(doc, recent = false) {
  const cover = doc.coverId
    ? `<img data-vought-blob="${escapeHtml(doc.coverId)}" alt="Cover for ${escapeHtml(doc.title)}" loading="lazy" />`
    : `<div class="user-document-cover-placeholder"><span>VOUGHT DOCUMENT</span><strong>${escapeHtml(doc.title || "Untitled Document")}</strong></div>`;
  const cls = recent ? "recently-card user-document-card" : "document-card user-document-card";
  return `<button class="${cls}" type="button" data-user-doc-id="${escapeHtml(doc.id)}"><div class="document-preview user-document-preview">${cover}</div><span class="document-title">${escapeHtml(doc.title || "Untitled Document")}</span></button>`;
}

function documentPlusButtonMarkup() {
  if (APP.portal.name !== "Shu") return "";
  return `<button class="document-plus-button" type="button" data-document-action="toggle-menu" aria-label="Create or open a document" aria-expanded="false">+</button>`;
}

function documentQuickMenuMarkup() {
  if (APP.portal.name !== "Shu" || !APP.documentMenuOpen) return "";
  return `<div class="document-quick-menu"><button type="button" data-document-action="protected-vault">Protected Vault</button><button type="button" data-document-action="new-document">New Document</button></div>`;
}

// The plus menu is updated in place. Re-rendering the entire Home/Document
// view here was causing a visible hitch because it rebuilt cards and listeners.
function toggleDocumentQuickMenu(triggerButton) {
  const existingMenu = pageContent.querySelector(".document-quick-menu");
  if (existingMenu) {
    existingMenu.remove();
    APP.documentMenuOpen = false;
    triggerButton.setAttribute("aria-expanded", "false");
    triggerButton.classList.remove("is-open");
    return;
  }

  const heading = triggerButton.closest(".document-section-heading");
  if (!heading) return;

  const menu = document.createElement("div");
  menu.className = "document-quick-menu";
  menu.setAttribute("role", "group");
  menu.setAttribute("aria-label", "Document actions");
  menu.innerHTML = `
    <button type="button" data-quick-document-action="protected-vault">Protected Vault</button>
    <button type="button" data-quick-document-action="new-document">New Document</button>
  `;
  heading.insertAdjacentElement("afterend", menu);
  APP.documentMenuOpen = true;
  triggerButton.setAttribute("aria-expanded", "true");
  triggerButton.classList.add("is-open");

  menu.addEventListener("click", (event) => {
    const choice = event.target.closest("[data-quick-document-action]");
    if (!choice) return;
    event.stopPropagation();
    APP.documentMenuOpen = false;
    if (choice.dataset.quickDocumentAction === "protected-vault") {
      APP.documentSubview = "vault";
      APP.vaultUnlocked = false;
    } else {
      APP.documentSubview = "composer";
      APP.editingDocumentId = null;
      APP.draftCoverId = null;
      APP.editorRange = null;
    }
    renderView("document");
  });
}

function shuDocumentCardsMarkup() {
  return `${documentCard("subject", "Personnel Profile")}${APP.userDocuments.map((doc) => userDocumentCardMarkup(doc)).join("")}`;
}

function fonziDocumentCardsMarkup() {
  const subjectFile = APP.subjectFileReleased ? documentCard("subject-file", "Subject's Personnel File") : "";
  const secretNote = isMissionFourAvailable() ? documentCard("secret-note-found", SECRET_NOTE_DISPLAY_NAME) : "";
  return `${documentCard("welcome", `Welcome, ${APP.portal.name}`)}${documentCard("personnel", profileTitle())}${subjectFile}${secretNote}`;
}

function documentsMarkup() {
  return `<div class="documents-grid">${APP.portal.name === "Shu" ? shuDocumentCardsMarkup() : fonziDocumentCardsMarkup()}</div>`;
}

function newDocumentComposerMarkup() {
  const existing = APP.editingDocumentId ? userDocumentById(APP.editingDocumentId) : null;
  const coverId = APP.draftCoverId || existing?.coverId || "";
  const cover = coverId
    ? `<img id="document-cover-preview" data-vought-blob="${escapeHtml(coverId)}" alt="Document cover preview" />`
    : `<div id="document-cover-preview" class="document-cover-empty"><span>UPLOAD COVER IMAGE</span><strong>＋</strong></div>`;
  return `
    <section class="document-editor-page fade-in">
      <div class="document-editor-head"><button class="support-back-button" type="button" data-document-action="back">←</button><h2>NEW DOCUMENT</h2></div>
      <div class="document-cover-upload-wrap"><button class="document-cover-upload" type="button" data-document-action="cover-upload">${cover}</button><input id="document-cover-file" type="file" accept="image/*" hidden /></div>
      <input id="document-editor-title" class="document-editor-title" type="text" placeholder="Title" maxlength="160" value="${escapeHtml(existing?.title || "")}" />
      <div class="document-editor-toolbar" role="toolbar" aria-label="Document formatting">
        <select id="document-font-select" aria-label="Font"><option value="Tektur">Tektur</option><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Courier New">Courier New</option><option value="Times New Roman">Times New Roman</option></select>
        <span class="document-toolbar-divider"></span>
        <button type="button" data-editor-command="bold" aria-label="Bold"><strong>B</strong></button>
        <button type="button" data-editor-command="italic" aria-label="Italic"><em>I</em></button>
        <button type="button" data-editor-command="strikeThrough" aria-label="Strikethrough"><s>S</s></button>
        <span class="document-toolbar-divider"></span>
        <button type="button" data-document-action="attachment-upload" aria-label="Upload a file" title="Upload a file">↥</button>
        <button type="button" data-document-action="save-draft" aria-label="Save document" title="Save">▣</button>
        <input id="document-attachment-files" type="file" multiple hidden />
      </div>
      <div id="document-editor-content" class="document-rich-editor" contenteditable="true" data-placeholder="Write your document here...">${existing ? existing.html : ""}</div>
      <div class="document-editor-footer"><span id="document-editor-status" aria-live="polite"></span><button type="button" class="document-establish-button" data-document-action="establish">ESTABLISH</button></div>
    </section>
  `;
}

function userDocumentDetailMarkup(doc) {
  const cover = doc.coverId ? `<div class="user-document-detail-cover"><img data-vought-blob="${escapeHtml(doc.coverId)}" alt="${escapeHtml(doc.title)} cover" /></div>` : "";
  return `<section class="user-document-detail fade-in"><div class="document-editor-head"><button class="support-back-button" type="button" data-document-action="back">←</button><h2>${escapeHtml(doc.title)}</h2><button class="user-document-edit-button" type="button" data-document-action="edit-document" data-user-doc-id="${escapeHtml(doc.id)}">EDIT</button></div>${cover}<article class="user-document-content">${sanitizeDocumentHtml(doc.html)}</article></section>`;
}

function fonziSecretNoteGateMarkup() {
  return `<section class="fonzi-secret-note-gate fade-in"><div class="document-editor-head"><button class="support-back-button" type="button" data-document-action="back" aria-label="Back to documents">←</button><h2>${escapeHtml(SECRET_NOTE_DISPLAY_NAME)}</h2></div><div class="fonzi-secret-note-gate-panel"><span class="fonzi-secret-note-overline">ENCRYPTED DOCUMENT</span><h3>SECRET NOTE</h3><p>Enter the password supplied by the designated support personnel to open this file.</p><form id="fonzi-secret-note-form"><label for="fonzi-secret-note-password">Document password</label><input id="fonzi-secret-note-password" type="password" autocomplete="off" spellcheck="false" /><div id="fonzi-secret-note-status" class="fonzi-secret-note-status" aria-live="polite"></div><button class="protected-vault-unlock" type="submit">OPEN DOCUMENT</button></form></div></section>`;
}

function fonziSecretNoteOpenedMarkup() {
  return `<section class="fonzi-secret-note-opened fade-in"><div class="document-editor-head"><button class="support-back-button" type="button" data-document-action="back" aria-label="Back to documents">←</button><h2>${escapeHtml(SECRET_NOTE_DISPLAY_NAME)}</h2></div><div class="fonzi-secret-note-opened-sheet"><img id="fonzi-secret-note-page" alt="Opened secret note" /></div></section>`;
}

async function decryptSecretNotePreview(password) {
  if (!window.crypto?.subtle) throw new Error("Secure decryption is unavailable in this browser context.");
  const response = await fetch("assets/secret-note-opened.enc?v=29", { cache: "no-store" });
  if (!response.ok) throw new Error("The encrypted note preview could not be loaded.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length <= 28) throw new Error("The encrypted note preview is incomplete.");
  const salt = bytes.slice(0, 16);
  const iv = bytes.slice(16, 28);
  const ciphertext = bytes.slice(28);
  const material = await window.crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]
  );
  const key = await window.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const plaintext = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode("Vought Secret Note Preview v1") },
    key,
    ciphertext
  );
  return URL.createObjectURL(new Blob([plaintext], { type: "image/webp" }));
}

function isMissionFourAvailable() {
  return APP.activeCode === FONZI_CODE && (
    APP.missions.some((mission) => mission.id === MISSION4_ID)
    || APP.completedMissions.some((mission) => mission.id === MISSION4_ID)
  );
}

function protectedVaultMarkup() {
  if (!APP.vaultUnlocked) {
    return `<section class="protected-vault-screen fade-in"><div class="security-watermark" aria-hidden="true"><svg viewBox="0 0 550 393" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M23 26H158L258 219L194 343L23 26Z"/><path fill="currentColor" d="M195 26H531L347 379H214L364 95H230L195 26Z"/></svg></div><form id="protected-vault-form" class="protected-vault-form"><button class="support-back-button" type="button" data-document-action="back" aria-label="Back to documents">←</button><label for="protected-vault-password">Password</label><input id="protected-vault-password" type="password" inputmode="numeric" maxlength="8" autocomplete="off" /><div id="protected-vault-status" class="protected-vault-status" aria-live="polite"></div><p class="protected-vault-hint">Hint: M/D/YY. 8 digits. Young to Old.<br>A pair of birthdays, woven into one key — the younger comes first.</p><button class="protected-vault-unlock" type="submit">UNLOCK</button></form></section>`;
  }
  // The secret note is part of the vault from the start. Mission 3 only
  // controls whether a download counts toward mission completion.
  const secretNote = `<button class="protected-secret-note" type="button" data-vault-download aria-label="Download ${escapeHtml(SECRET_NOTE_DISPLAY_NAME)}">
       <span class="protected-secret-note-preview-card" aria-hidden="true">
         <img src="assets/secret-note-mission-preview.webp?v=29" alt="" loading="lazy" />
         <span class="protected-secret-note-morse">..-. --- .-. / -.-- --- ..-</span>
       </span>
       <span class="protected-secret-note-title">${escapeHtml(SECRET_NOTE_DISPLAY_NAME)}</span>
     </button>`;
  return `<section class="protected-vault-content fade-in"><div class="document-editor-head"><button class="support-back-button" type="button" data-document-action="back">←</button><h2>PROTECTED VAULT</h2></div>${secretNote}</section>`;
}

function bindDocumentActions() {
  document.querySelectorAll("[data-document-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const action = button.dataset.documentAction;
      if (action === "toggle-menu") {
        toggleDocumentQuickMenu(button);
      } else if (action === "new-document") {
        APP.documentMenuOpen = false;
        APP.documentSubview = "composer";
        APP.editingDocumentId = null;
        APP.draftCoverId = null;
        APP.editorRange = null;
        renderView("document");
      } else if (action === "protected-vault") {
        APP.documentMenuOpen = false;
        APP.documentSubview = "vault";
        APP.vaultUnlocked = false;
        renderView("document");
      } else if (action === "back") {
        APP.documentSubview = "list";
        APP.documentMenuOpen = false;
        renderView("document");
      } else if (action === "cover-upload") {
        document.getElementById("document-cover-file")?.click();
      } else if (action === "attachment-upload") {
        rememberDocumentEditorRange();
        document.getElementById("document-attachment-files")?.click();
      } else if (action === "save-draft") {
        await saveUserDocument(false);
      } else if (action === "establish") {
        await saveUserDocument(true);
      } else if (action === "edit-document") {
        APP.editingDocumentId = button.dataset.userDocId;
        APP.draftCoverId = userDocumentById(APP.editingDocumentId)?.coverId || null;
        APP.editorRange = null;
        APP.documentSubview = "composer";
        renderView("document");
      }
    });
  });

  document.querySelectorAll("[data-user-doc-id]").forEach((card) => {
    if (card.dataset.documentAction) return;
    card.addEventListener("click", () => {
      const id = card.dataset.userDocId;
      const doc = userDocumentById(id);
      if (!doc) return;
      recordRecentlyOpened(`userdoc:${id}`);
      APP.documentSubview = `view:${id}`;
      renderView("document");
    });
  });

  const vaultForm = document.getElementById("protected-vault-form");
  if (vaultForm) {
    vaultForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = document.getElementById("protected-vault-password").value.trim();
      const status = document.getElementById("protected-vault-status");
      if (value !== PROTECTED_VAULT_PASSWORD) {
        status.textContent = "Incorrect password.";
        status.classList.add("is-error");
        return;
      }
      APP.vaultUnlocked = true;
      APP.documentSubview = "vault-open";
      if (isMissionThreeReleased()) {
        recordMissionThreeGlobalMilestone("subjectVaultAccessed");
      }
      renderView("document");
    });
  }

  document.querySelectorAll("[data-vault-download]").forEach((button) => button.addEventListener("click", downloadSecretNote));

  const fonziSecretNoteForm = document.getElementById("fonzi-secret-note-form");
  if (fonziSecretNoteForm) {
    fonziSecretNoteForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const passwordInput = document.getElementById("fonzi-secret-note-password");
      const password = passwordInput?.value.trim() || "";
      const status = document.getElementById("fonzi-secret-note-status");
      const submitButton = fonziSecretNoteForm.querySelector('button[type="submit"]');
      if (!password) {
        if (status) status.textContent = "Enter the document password.";
        return;
      }
      if (submitButton) submitButton.disabled = true;
      if (status) {
        status.textContent = "Verifying document...";
        status.classList.remove("is-error");
      }
      try {
        const previewUrl = await decryptSecretNotePreview(password);
        if (APP.secretNotePreviewUrl) URL.revokeObjectURL(APP.secretNotePreviewUrl);
        APP.secretNotePreviewUrl = previewUrl;
        APP.documentSubview = "secret-note-opened";
        renderView("document");
        const openedNoteImage = pageContent.querySelector("#fonzi-secret-note-page");
        if (!openedNoteImage) throw new Error("The Secret Note viewer could not be prepared.");
        openedNoteImage.addEventListener("load", () => completeMission(MISSION4_ID), { once: true });
        openedNoteImage.addEventListener("error", () => showToast("Unable to open file", "The Secret Note could not be displayed. Please try again."), { once: true });
        openedNoteImage.src = previewUrl;
      } catch (error) {
        if (status) {
          status.textContent = error?.name === "OperationError" ? "Incorrect password." : "Unable to open the file. Please try again.";
          status.classList.add("is-error");
        }
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  const coverInput = document.getElementById("document-cover-file");
  if (coverInput) {
    coverInput.addEventListener("change", async () => {
      const file = coverInput.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast("Unsupported cover", "Please choose an image file for the cover.");
        return;
      }
      try {
        APP.draftCoverId = await storeDocumentFile(file);
        const url = await getDocumentBlobUrl(APP.draftCoverId);
        const preview = document.getElementById("document-cover-preview");
        if (preview) {
          if (preview.tagName === "IMG") preview.src = url;
          else preview.outerHTML = `<img id="document-cover-preview" src="${url}" alt="Document cover preview" />`;
        }
        showToast("Cover uploaded", file.name);
      } catch (error) { showToast("Upload failed", error.message || "Could not save the cover image."); }
    });
  }

  const attachmentInput = document.getElementById("document-attachment-files");
  if (attachmentInput) {
    attachmentInput.addEventListener("change", async () => {
      const files = [...(attachmentInput.files || [])];
      for (const file of files) {
        try {
          const id = await storeDocumentFile(file);
          const safeName = escapeHtml(file.name || "Uploaded file");
          if (file.type.startsWith("image/")) {
            insertDocumentHtmlAtCursor(`<img class="document-inline-image" data-vought-blob="${id}" data-vought-name="${safeName}" alt="${safeName}" />`);
          } else {
            insertDocumentHtmlAtCursor(`<a class="document-inline-attachment" data-vought-blob="${id}" data-vought-name="${safeName}" href="#">${safeName}</a>`);
          }
        } catch (error) { showToast("Upload failed", `${file.name}: ${error.message || "Could not save file."}`); }
      }
      attachmentInput.value = "";
      hydrateDocumentMedia(document.getElementById("document-editor-content"));
    });
  }

  const editor = document.getElementById("document-editor-content");
  if (editor) {
    ["keyup", "mouseup", "input", "focus"].forEach((eventName) => editor.addEventListener(eventName, rememberDocumentEditorRange));
    editor.addEventListener("input", () => {
      const status = document.getElementById("document-editor-status");
      if (status) status.textContent = "Unsaved changes";
    });
  }

  document.querySelectorAll("[data-editor-command]").forEach((button) => button.addEventListener("click", () => {
    const editor = document.getElementById("document-editor-content");
    if (editor) {
      editor.focus();
      const selection = window.getSelection();
      if (APP.editorRange && selection) {
        selection.removeAllRanges();
        selection.addRange(APP.editorRange);
      }
    }
    document.execCommand(button.dataset.editorCommand, false, null);
    rememberDocumentEditorRange();
  }));
  const fontSelect = document.getElementById("document-font-select");
  if (fontSelect) fontSelect.addEventListener("change", () => {
    const editor = document.getElementById("document-editor-content");
    editor?.focus();
    const selection = window.getSelection();
    if (APP.editorRange && selection) {
      selection.removeAllRanges();
      selection.addRange(APP.editorRange);
    }
    document.execCommand("fontName", false, fontSelect.value);
    rememberDocumentEditorRange();
  });
}

function rememberDocumentEditorRange() {
  const editor = document.getElementById("document-editor-content");
  const selection = window.getSelection();
  if (!editor || !selection || !selection.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (editor.contains(range.commonAncestorContainer)) APP.editorRange = range.cloneRange();
}

function insertDocumentHtmlAtCursor(html) {
  const editor = document.getElementById("document-editor-content");
  if (!editor) return;
  const selection = window.getSelection();
  let range = null;
  if (APP.editorRange && editor.contains(APP.editorRange.commonAncestorContainer)) {
    range = APP.editorRange.cloneRange();
  } else if (selection?.rangeCount) {
    const current = selection.getRangeAt(0);
    if (editor.contains(current.commonAncestorContainer)) range = current.cloneRange();
  }
  editor.focus();
  if (!range) {
    editor.insertAdjacentHTML("beforeend", html);
    rememberDocumentEditorRange();
    return;
  }
  range.deleteContents();
  const fragment = range.createContextualFragment(html);
  const last = fragment.lastChild;
  range.insertNode(fragment);
  if (last && selection) {
    range.setStartAfter(last);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    APP.editorRange = range.cloneRange();
  }
}

async function saveUserDocument(establish = false) {
  const titleInput = document.getElementById("document-editor-title");
  const editor = document.getElementById("document-editor-content");
  const status = document.getElementById("document-editor-status");
  const title = titleInput?.value.trim() || "";
  if (!title) {
    if (status) status.textContent = "Enter a title before saving.";
    titleInput?.focus();
    return;
  }
  const existing = APP.editingDocumentId ? userDocumentById(APP.editingDocumentId) : null;
  const id = existing?.id || makeLocalId("document");
  const html = sanitizeDocumentHtml(editor?.innerHTML || "");
  const updated = {
    id, title, html,
    coverId: APP.draftCoverId || existing?.coverId || null,
    established: Boolean(establish || existing?.established),
    createdAt: existing?.createdAt || Date.now(),
    updatedAt: Date.now(),
  };
  if (existing) APP.userDocuments = APP.userDocuments.map((item) => item.id === id ? updated : item);
  else APP.userDocuments.unshift(updated);
  APP.editingDocumentId = id;
  saveSession();
  if (establish) {
    APP.documentSubview = "list";
    APP.draftCoverId = null;
    showToast("Document established", `${title} has been saved to Document.`);
    renderView("document");
  } else {
    if (status) status.textContent = "Saved";
    showToast("Document saved", title);
  }
}

function previewMarkup(id, variant = "card") {
  if (id === "subject" && APP.portal.name === "Shu") {
    return `<div class="document-preview document-preview--pdf ${variant === "large" ? "document-preview--large" : ""}"><img src="assets/subject-personnel-file-preview.webp" alt="Personnel Profile cover" loading="lazy" /></div>`;
  }
  if (id === "personnel" || id === "subject") {
    return `
      <div class="document-preview document-preview--pdf ${variant === "large" ? "document-preview--large" : ""}">
        <img src="assets/personnel-profile-preview.png" alt="First page preview of ${profileTitle()}" loading="lazy" />
      </div>
    `;
  }

  if (id === "welcome") {
    return `
      <div class="document-preview document-preview--pdf document-preview--welcome-note ${variant === "large" ? "document-preview--large" : ""}">
        <img src="assets/welcome-note-preview.png" alt="First page preview of Welcome, ${APP.portal.name}" loading="lazy" />
      </div>
    `;
  }

  if (id === "subject-file") {
    return `
      <div class="document-preview document-preview--pdf ${variant === "large" ? "document-preview--large" : ""}">
        <img src="assets/subject-personnel-file-preview.webp" alt="First page preview of Subject's Personnel File" loading="lazy" />
      </div>
    `;
  }

  if (id === "secret-note-found") {
    return `<div class="document-preview document-preview--mission-secret-note"><img src="assets/secret-note-mission-preview.webp?v=29" alt="Secret note preview" loading="lazy" /><span>..-. --- .-. / -.-- --- ..-</span></div>`;
  }

  if (id === "secret-note-download") {
    return `
      <div class="document-preview document-preview--secret-note ${variant === "large" ? "document-preview--large" : ""}">
        <span>PERSONAL VAULT</span>
        <strong>SECRET NOTE</strong>
        <i>DOWNLOADABLE FILE</i>
      </div>
    `;
  }

  return `
    <div class="document-preview document-preview--welcome ${variant === "large" ? "document-preview--large" : ""}">
      <div class="welcome-preview-copy">${APP.portal.welcome}<span>_</span></div>
      <div class="welcome-preview-line"></div>
    </div>
  `;
}

function documentCard(id, title, enabled = true) {
  const selected = APP.selectedDocument === id ? "is-selected" : "";
  const disabled = enabled ? "" : "is-disabled";
  const tag = enabled ? "button" : "div";
  const attrs = enabled
    ? `type="button" data-document-id="${id}"`
    : `aria-disabled="true"`;

  return `
    <${tag} class="document-card ${selected} ${disabled}" ${attrs}>
      ${previewMarkup(id)}
      <span class="document-title">${title}</span>
    </${tag}>
  `;
}

function renderRecently() {
  if (!APP.recentlyOpened.length) return `<div class="empty-state">Open a file to start</div>`;
  return `<div class="recently-grid">${APP.recentlyOpened.map((item) => {
    if (String(item.id).startsWith("userdoc:")) {
      const doc = userDocumentById(String(item.id).slice(8));
      return doc ? userDocumentCardMarkup(doc, true) : "";
    }
    return `<button class="recently-card" type="button" data-document-id="${escapeHtml(item.id)}">${previewMarkup(item.id)}<span class="document-title">${escapeHtml(item.title)}</span></button>`;
  }).join("")}</div>`;
}

function isMissionThreeReleased() {
  const fonziState = loadProgress(FONZI_CODE);
  if (!fonziState) return false;
  const missionId = "mission-subject-vault-download";
  const active = Array.isArray(fonziState.missions)
    && fonziState.missions.some((mission) => mission.id === missionId);
  const completed = Array.isArray(fonziState.completedMissions)
    && fonziState.completedMissions.some((mission) => mission.id === missionId);
  return active || completed;
}


function bindDocumentCards() {
  document.querySelectorAll("[data-document-id]").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.documentId;
      APP.selectedDocument = id;
      document.querySelectorAll(".document-card, .recently-card").forEach((item) => item.classList.toggle("is-selected", item === card));
      if (id === "secret-note-download") { downloadSecretNote(); return; }
      if (id === "secret-note-found" && APP.activeCode === FONZI_CODE && isMissionFourAvailable()) {
        APP.documentSubview = "secret-note-gate";
        renderView("document");
        return;
      }
      if (id === "welcome" || id === "personnel" || id === "subject" || id === "subject-file") { openDocument(id); return; }
      recordRecentlyOpened(id);
      renderView(APP.currentView);
    });
  });
  bindDocumentActions();
  hydrateDocumentMedia(pageContent);
}

function documentTitle(id) {
  if (String(id).startsWith("userdoc:")) return userDocumentTitle(String(id).slice(8));
  if (id === "welcome") return `Welcome, ${APP.portal.name}`;
  if (id === "subject-file") return "Subject's Personnel File";
  if (id === "secret-note-download" || id === "secret-note-found") return SECRET_NOTE_DISPLAY_NAME;
  if (id === "subject" && APP.portal.name === "Shu") return "Personnel Profile";
  return profileTitle();
}

function recordRecentlyOpened(id) {
  const title = documentTitle(id);
  APP.recentlyOpened = [
    { id, title },
    ...APP.recentlyOpened.filter((item) => item.id !== id),
  ].slice(0, 4);
  saveSession();
}

const SUPPORT_MESSAGES = {
  "First Contact": {
    body: `Hello,\n\nI’ve found the vault.\nI was instructed to reach out to you after familiarising myself with it, so I suppose this is where I’m meant to make first contact.\n\nI’ve had a look around and, so far, everything seems to be in order. I’m assuming there’s more to this than what’s immediately visible, so I’ll leave the rest for you to explain.\n\nLooking forward to hearing from you.\n\nFonzi\nEmployee ID: VGT-FNZ-4798`,
    reply: `Greetings, Fonzi\n\nThank you for your contact.\n\nYour first assignment has been issued.\n\nYou are hereby instructed to investigate an employee suspected of espionage: Subject: Shu.\n\nBegin by reviewing the Personnel Profile provided under DOCUMENT. Your objective is to identify a way to access Shu’s personal vault and locate the evidence stored within.\n\nThe evidence you are looking for is a secret note hidden somewhere inside the vault.\n\nProceed carefully. Not everything is where you expect it to be.\n\nGood luck, Fonzi.\n\n— Vault Administration`,
  },
  "Security Code Support": {
    body: `Hello,\n\nI’m currently unable to access the vault associated with Subject: Shu.\nI believe there is a security code required for access, but I have not yet been able to determine where it is located.\nCould you provide some guidance on where I should look?\n\nFonzi\nEmployee ID: VGT-FNZ-4798`,
    reply: `Hello Fonzi,\n\nThe security code follows a specific rule and uses a fixed format:\n\nVGT-ABC-1234\n\nThe pattern should be enough to narrow your search. The rest is for you to figure out.\n\nGood luck.\n— Vault Administration`,
  },
  "Open Downloaded File": {
    body: `Hello,\n\nI’ve downloaded a file from the vault, but it appears to be password-protected.\nCould you let me know what password is required to open it?\n\nThanks.\n\nFonzi\nEmployee ID: VGT-FNZ-4798`,
    reply: `Hello Fonzi,\n\nEncrypted documents downloaded from the vault are protected using the security code of the employee who owns the vault from which the document was downloaded.\n\nUse the corresponding employee’s security code to access the file.\n\nGood luck.\n— Vault Administration`,
  },
  "Send to Shu": {
    body: "Found you",
    reply: "For you. Use this to log in: VGT-SHN-2108",
  },
};

const SUPPORT_MESSAGE_ORDER = ["First Contact", "Security Code Support", "Open Downloaded File"];

function isSendToShuEligible(to = APP.supportRecipient) {
  return APP.activeCode === FONZI_CODE
    && String(to || "").trim().toLowerCase() === SHU_EASTER_EGG_ADDRESS;
}

function readShuInboxStore() {
  try {
    const value = JSON.parse(localStorage.getItem(SHU_INBOX_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function writeShuInboxStore(items) {
  try {
    localStorage.setItem(SHU_INBOX_KEY, JSON.stringify(items));
  } catch (error) {
    console.warn("Unable to save the cross-portal Shu inbox message:", error);
  }
}

function storeFonziMessageForShu(sent) {
  if (!sent || sent.subject !== "Send to Shu") return;
  const messages = readShuInboxStore();
  if (!messages.some((item) => item.id === sent.id)) {
    messages.unshift({
      id: sent.id,
      from: "Fonzi",
      to: SHU_EASTER_EGG_ADDRESS,
      subject: "Found you",
      body: "Found you",
      createdAt: sent.createdAt || Date.now(),
    });
    writeShuInboxStore(messages);
  }
}

function getFonziMessagesToShu() {
  // Use a dedicated shared same-origin inbox so the message remains visible
  // after switching from the Fonzi progress record to the Shu progress record.
  const shared = readShuInboxStore();
  const state = loadProgress(FONZI_CODE);
  const legacy = (Array.isArray(state?.supportSent) ? state.supportSent : [])
    .filter((item) => item.subject === "Send to Shu")
    .map((item) => ({
      id: item.id,
      from: "Fonzi",
      to: item.to || SHU_EASTER_EGG_ADDRESS,
      subject: "Found you",
      body: "Found you",
      createdAt: item.createdAt || Date.now(),
    }));
  const merged = new Map();
  [...legacy, ...shared].forEach((item) => { if (item?.id) merged.set(item.id, item); });
  const items = [...merged.values()].sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
  // Migrate legacy messages automatically so new and old sends share one source.
  writeShuInboxStore(items);
  return items.map((item) => ({
    ...item,
    inboxType: "received",
    from: "Fonzi",
    subject: "Found you",
    unread: !APP.readReceivedMessageIds.includes(item.id),
  }));
}

function supportInboxItems() {
  const incoming = APP.portal.name === "Shu" ? getFonziMessagesToShu() : [];
  return [...APP.supportReplies.map((item) => ({ ...item, inboxType: "reply" })), ...incoming]
    .sort((a, b) => b.createdAt - a.createdAt);
}

function supportInboxMarkup() {
  const items = supportInboxItems();
  if (!items.length) return `<div class="support-empty">${APP.portal.name === "Shu" ? "No messages yet" : "No reply yet. Send a message to start"}</div>`;
  return `<div class="support-list">${items.map((item) => {
    if (item.inboxType === "received") {
      return `<button class="support-list-item ${item.unread ? "is-unread" : ""}" type="button" data-support-received="${escapeHtml(item.id)}"><span class="support-list-subject">${escapeHtml(item.subject)}</span><span class="support-list-sender">From: Fonzi</span>${item.unread ? '<span class="support-unread-dot" aria-label="New message"></span>' : ""}</button>`;
    }
    return `<button class="support-list-item ${item.unread ? "is-unread" : ""}" type="button" data-support-reply="${escapeHtml(item.id)}"><span class="support-list-subject">${escapeHtml(item.subject)}</span>${item.unread ? '<span class="support-unread-dot" aria-label="New reply"></span>' : ""}</button>`;
  }).join("")}</div>`;
}

function supportReceivedDetailMarkup(item) {
  return `<section class="support-reply-fullscreen fade-in"><div class="support-reply-head"><button class="support-back-button" type="button" data-support-action="inbox" aria-label="Back to inbox">←</button><h2>INBOX MESSAGE</h2></div><div class="support-reply-panel"><div class="support-message-meta"><span>From:</span><strong>Fonzi</strong></div><div class="support-message-meta"><span>To:</span><strong>${escapeHtml(SHU_EASTER_EGG_ADDRESS)}</strong></div><div class="support-message-meta"><span>Subject:</span><strong>Found you</strong></div><div class="support-message-body support-reply-body">${escapeHtml(item.body)}</div></div></section>`;
}

function supportMessageMarkup(item) {
  return `
    <article class="support-message-card">
      <div class="support-message-meta">
        <span>To:</span>
        <strong>${item.to}</strong>
      </div>
      <div class="support-message-meta">
        <span>Subject:</span>
        <strong>${item.subject}</strong>
      </div>
      <div class="support-message-body">${item.body}</div>
    </article>
  `;
}

function supportReplyDetailMarkup(item) {
  return `
    <section class="support-reply-fullscreen fade-in">
      <div class="support-reply-head">
        <button class="support-back-button" type="button" data-support-action="inbox" aria-label="Back to inbox">←</button>
        <h2>REPLY</h2>
      </div>
      <div class="support-reply-panel">
        <div class="support-message-meta">
          <span>To:</span>
          <strong>${APP.activeCode}</strong>
        </div>
        <div class="support-message-meta">
          <span>Subject:</span>
          <strong>${item.subject}</strong>
        </div>
        <div class="support-message-body support-reply-body">${escapeHtml(item.body)}</div>
      </div>
    </section>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function supportComposeMarkup() {
  if (APP.portal.name === "Shu") {
    return `<section class="support-compose fade-in"><div class="support-compose-head"><button class="support-back-button" type="button" data-support-action="inbox" aria-label="Back to inbox">←</button><h2>SEND</h2></div><form id="support-form" class="support-form shu-support-form" novalidate><div class="support-field support-field--to"><label for="support-to">To:</label><input id="support-to" name="to" type="text" autocomplete="off" spellcheck="false" value="" /></div><div class="support-field support-field--subject"><label for="support-subject">Subject:</label><input id="support-subject" name="subject" type="text" autocomplete="off" value="" /></div><div class="support-message-area"><textarea id="support-manual-body" name="message" class="support-manual-body" placeholder="" rows="12"></textarea></div><div class="support-compose-bottom shu-support-compose-bottom"><div class="support-send-area"><div id="support-form-status" class="support-form-status" aria-live="polite"></div><button class="support-send-button" type="submit">SEND</button></div></div></form></section>`;
  }
  const sendToShuAvailable = isSendToShuEligible(APP.supportRecipient);
  if (APP.supportSelectedSubject === "Send to Shu" && !sendToShuAvailable) {
    APP.supportSelectedSubject = null;
  }
  const selectedSubject = APP.supportSelectedSubject;
  const selected = selectedSubject ? SUPPORT_MESSAGES[selectedSubject] : null;

  return `
    <section class="support-compose fade-in">
      <div class="support-compose-head">
        <button class="support-back-button" type="button" data-support-action="inbox" aria-label="Back to inbox">←</button>
        <h2>SEND</h2>
      </div>
      <form id="support-form" class="support-form" novalidate>
        <div class="support-field support-field--to">
          <label for="support-to">To:</label>
          <input id="support-to" name="to" type="text" autocomplete="off" spellcheck="false" placeholder="" value="${escapeHtml(APP.supportRecipient)}" />
        </div>
        <div class="support-field support-field--subject">
          <span class="support-field-label">Subject:</span>
          <div class="support-selected-subject">${selectedSubject || ""}</div>
        </div>
        <div class="support-message-area">
          <div class="support-message-body-editor">${selected ? selected.body.replace(/\n/g, "<br>") : ""}</div>
        </div>
        <div class="support-compose-bottom">
          <div class="support-choice-list" role="listbox" aria-label="Choose message">
            ${SUPPORT_MESSAGE_ORDER.map((subject) => `
              <button
                class="support-choice ${selectedSubject === subject ? "is-selected" : ""}"
                type="button"
                data-support-choice="${subject}"
                role="option"
                aria-selected="${selectedSubject === subject}"
              >${subject}</button>
            `).join("")}
            ${APP.activeCode === FONZI_CODE ? `
              <button
                class="support-choice ${selectedSubject === "Send to Shu" ? "is-selected" : ""}"
                type="button"
                data-support-choice="Send to Shu"
                role="option"
                aria-selected="${selectedSubject === "Send to Shu"}"
                ${sendToShuAvailable ? "" : "hidden"}
              >Send to Shu</button>
            ` : ""}
          </div>
          <div class="support-send-area">
            <div id="support-form-status" class="support-form-status" aria-live="polite"></div>
            <button class="support-send-button" type="submit">SEND</button>
          </div>
        </div>
      </form>
    </section>
  `;
}

function supportViewMarkup() {
  if (APP.supportView === "compose") return supportComposeMarkup();

  if (APP.supportView.startsWith("received:")) {
    const id = APP.supportView.slice(9);
    const item = getFonziMessagesToShu().find((message) => message.id === id);
    if (!item) { APP.supportView = "inbox"; return supportInboxPageMarkup(); }
    return supportReceivedDetailMarkup(item);
  }
  if (APP.supportView.startsWith("reply:")) {
    const id = APP.supportView.slice(6);
    const item = APP.supportReplies.find((reply) => reply.id === id);
    if (!item) { APP.supportView = "inbox"; return supportInboxPageMarkup(); }
    item.unread = false;
    return supportReplyDetailMarkup(item);
  }
  return supportInboxPageMarkup();
}

function supportInboxPageMarkup() {
  return `
    <section class="support-page fade-in">
      <div class="support-title-row">
        <h1 class="page-title">Inbox</h1>
        <button class="support-compose-button" type="button" data-support-action="compose" aria-label="Send a message">
          <span class="support-plus">+</span>
          <span class="support-compose-tooltip">Send a message</span>
        </button>
      </div>
      ${supportInboxMarkup()}
    </section>
  `;
}

function bindSupport() {
  document.querySelectorAll("[data-support-action]").forEach((button) => {
    button.addEventListener("click", () => {
      APP.supportView = button.dataset.supportAction;
      if (APP.supportView === "compose") {
        APP.supportSelectedSubject = null;
        APP.supportRecipient = APP.portal.name === "Fonzi" && APP.supportSent.length ? SUPPORT_ADDRESS : "";
        saveSession();
      }
      renderView("support");
    });
  });

  document.querySelectorAll("[data-support-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.supportChoice === "Send to Shu"
        && !isSendToShuEligible(document.getElementById("support-to")?.value)) return;
      APP.supportSelectedSubject = button.dataset.supportChoice;
      renderView("support");
      window.setTimeout(() => document.getElementById("support-to")?.focus(), 0);
    });
  });

  document.querySelectorAll("[data-support-reply]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = APP.supportReplies.find((reply) => reply.id === button.dataset.supportReply);
      if (!item) return;
      item.unread = false;
      APP.supportView = `reply:${item.id}`;
      handleOpenedSupportReply(item);
      renderView("support");
    });
  });

  document.querySelectorAll("[data-support-received]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.supportReceived;
      if (!getFonziMessagesToShu().some((item) => item.id === id)) return;
      if (!APP.readReceivedMessageIds.includes(id)) APP.readReceivedMessageIds.push(id);
      APP.supportView = `received:${id}`;
      saveSession();
      renderView("support");
    });
  });

  const form = document.getElementById("support-form");
  if (!form) return;
  if (APP.portal.name === "Shu") {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const to = form.elements.to.value.trim();
      const subject = form.elements.subject.value.trim();
      const body = form.elements.message.value.trim();
      const status = document.getElementById("support-form-status");
      if (!to || !subject || !body) {
        status.textContent = "Complete the message before sending.";
        status.className = "support-form-status is-error";
        return;
      }
      APP.supportSent.unshift({ id: makeLocalId("shu-sent"), to, subject, body, createdAt: Date.now() });
      saveSession();
      status.textContent = "Sent!";
      status.className = "support-form-status is-success";
      showToast("Message sent", "Your message has been saved to the outbox.");
      window.setTimeout(() => { APP.supportView = "inbox"; renderView("support"); }, 500);
    });
    return;
  }

  const recipientInput = form.elements.to;
  recipientInput.addEventListener("input", () => {
    APP.supportRecipient = recipientInput.value;
    const sendToShuButton = form.querySelector('[data-support-choice="Send to Shu"]');
    if (sendToShuButton) sendToShuButton.hidden = !isSendToShuEligible(recipientInput.value);

    if (!isSendToShuEligible(recipientInput.value) && APP.supportSelectedSubject === "Send to Shu") {
      APP.supportSelectedSubject = null;
      const subjectLabel = form.querySelector(".support-selected-subject");
      const messageBody = form.querySelector(".support-message-body-editor");
      if (subjectLabel) subjectLabel.textContent = "";
      if (messageBody) messageBody.textContent = "";
      form.querySelectorAll("[data-support-choice]").forEach((choice) => {
        choice.classList.remove("is-selected");
        choice.setAttribute("aria-selected", "false");
      });
    }
    saveSession();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const to = form.elements.to.value.trim();
    const subject = APP.supportSelectedSubject;
    const message = subject ? SUPPORT_MESSAGES[subject] : null;
    const status = document.getElementById("support-form-status");

    const validRecipient = subject === "Send to Shu"
      ? isSendToShuEligible(to)
      : Boolean(to) && to.toLowerCase() === SUPPORT_ADDRESS;
    if (!validRecipient) {
      status.textContent = "Invalid address!";
      status.className = "support-form-status is-error";
      return;
    }

    if (!message) {
      status.textContent = "Choose a message first.";
      status.className = "support-form-status is-error";
      return;
    }

    const sent = {
      id: `sent-${Date.now()}`,
      to,
      subject,
      body: message.body,
      createdAt: Date.now(),
    };
    APP.supportSent.unshift(sent);
    if (subject === "Send to Shu" && APP.activeCode === FONZI_CODE) {
      storeFonziMessageForShu(sent);
    }
    // After the first successful send, keep the official support address as the
    // default recipient. A one-off Send to Shu address must never replace it.
    APP.supportRecipient = SUPPORT_ADDRESS;
    saveSession();
    status.textContent = "Sent!";
    status.className = "support-form-status is-success";
    if (subject === "Send to Shu") {
      showToast("Message sent", "Your message has been sent to Shu.");
    } else {
      showToast("Message sent", "Your message has been sent to Vault Administration.");
    }

    if (subject === "First Contact" && APP.portal.name === "Fonzi") {
      completeMission("mission-welcome");
    }

    if (subject === "Security Code Support" && APP.activeCode === FONZI_CODE) {
      const missionThree = APP.missions.find((mission) => mission.id === "mission-subject-vault-download");
      if (missionThree && !missionThree.tipAdded && !missionThree.tipSuppressed && missionThree.tipDueAt) {
        if (Date.now() < missionThree.tipDueAt) {
          missionThree.tipSuppressed = true;
          missionThree.tipDueAt = null;
          saveSession();
        } else {
          applyMissionThreeTip(missionThree);
        }
      }
    }

    // The reply arrives after 10 seconds. The due time is persisted for this browser tab.
    scheduleReply(sent, Date.now() + 10000);
  });
}

function scheduleReply(sent, dueAt) {
  const scheduledForCode = APP.activeCode;
  const existing = APP.pendingReplies.find((item) => item.sentId === sent.id);
  if (!existing) {
    APP.pendingReplies.push({ sentId: sent.id, subject: sent.subject, dueAt });
    saveSession();
  }
  const delay = Math.max(0, dueAt - Date.now());
  window.setTimeout(() => {
    if (APP.activeCode !== scheduledForCode) return;
    APP.pendingReplies = APP.pendingReplies.filter((item) => item.sentId !== sent.id);
    simulateReply(sent);
  }, delay);
}

function resumePendingReplies() {
  if (!APP.pendingReplies.length) return;
  const pending = [...APP.pendingReplies];
  pending.forEach((item) => {
    const sent = APP.supportSent.find((message) => message.id === item.sentId);
    if (sent) scheduleReply(sent, item.dueAt);
  });
}

function simulateReply(sent) {
  const message = SUPPORT_MESSAGES[sent.subject];
  if (!message) return;

  const reply = {
    id: `reply-${Date.now()}`,
    subject: `Re: ${sent.subject}`,
    sourceSubject: sent.subject,
    body: message.reply,
    createdAt: Date.now(),
    unread: true,
  };
  APP.supportReplies.unshift(reply);
  APP.supportView = "inbox";

  const isFoundYouReply = sent.subject === "Send to Shu" && APP.activeCode === FONZI_CODE;
  const achievementWasNew = isFoundYouReply && !APP.achievements.includes("found-you");
  if (achievementWasNew) APP.achievements.push("found-you");

  saveSession();
  if (APP.currentView === "support") renderView("support");
  if (achievementWasNew) {
    showToast("Achievement: Found you", "A hidden contact has been established.", () => openSupportReplyFromNotification(reply.id));
  } else {
    showToast("New reply", reply.subject, () => openSupportReplyFromNotification(reply.id));
  }

}

function showToast(title, message, action = null) {
  if (!toastContainer) return;
  const toast = document.createElement("button");
  toast.type = "button";
  toast.className = "toast-notification";
  toast.innerHTML = `<strong>${title}</strong><span>${message}</span>`;
  toast.addEventListener("click", () => {
    toast.remove();
    if (typeof action === "function") action();
  });
  toastContainer.appendChild(toast);
  window.setTimeout(() => toast.remove(), 6500);
}

function openSupportReplyFromNotification(replyId) {
  const reply = APP.supportReplies.find((item) => item.id === replyId);
  if (!reply) return;
  reply.unread = false;
  handleOpenedSupportReply(reply);
  APP.currentView = "support";
  APP.supportView = `reply:${replyId}`;
  toggleSidebar(false);
  renderView("support");
  saveSession();
}

function handleOpenedSupportReply(reply) {
  const isFirstContactReply = reply.sourceSubject === "First Contact"
    || /^re:\s*first contact$/i.test(String(reply.subject || ""));
  if (!isFirstContactReply || APP.activeCode !== FONZI_CODE) return;
  unlockSubjectPersonnelFile();
}

function unlockSubjectPersonnelFile({ notify = true } = {}) {
  const missionId = "mission-first-contact-reply";
  APP.subjectFileReleased = true;
  const missionExists = APP.missions.some((mission) => mission.id === missionId)
    || APP.completedMissions.some((mission) => mission.id === missionId);

  if (!missionExists) {
    addMission({
      id: missionId,
      title: "Mission 2",
      body: `Objective\nRead the personnel file of the subject.\n\nBriefing\nA new personnel file has been released in the Document section. Open the file and review its contents carefully. Further instructions will be issued once the document has been reviewed.`,
    });
    if (notify) {
      showToast("New mission", "Mission 2 has been issued. A new personnel file is now available in Document.", () => openMissionFromNotification(missionId));
    }
  } else {
    const existing = APP.missions.find((mission) => mission.id === missionId)
      || APP.completedMissions.find((mission) => mission.id === missionId);
    if (existing) {
      existing.title = "Mission 2";
      existing.body = `Objective\nRead the personnel file of the subject.\n\nBriefing\nA new personnel file has been released in the Document section. Open the file and review its contents carefully. Further instructions will be issued once the document has been reviewed.`;
    }
  }
  saveSession();
}

function notifyMission(title = "New mission", message = "A new mission has been issued.", action = null) {
  showToast(title, message, action);
}

function missionPreviewMarkup(mission) {
  return `
    <div class="document-preview mission-preview mission-preview--image">
      <img src="assets/mission-new-preview.webp" alt="${escapeHtml(mission.title)} mission cover" loading="lazy" />
    </div>
  `;
}

function missionMarkup() {
  if (!APP.missions.length) {
    return `<div class="mission-empty">No mission has been issued.</div>`;
  }

  const missions = [...APP.missions].sort((a, b) => b.createdAt - a.createdAt);

  return `
    <div class="mission-list">
      ${missions.map((mission) => `
        <button class="mission-card ${mission.unread ? "is-unread" : ""}" type="button" data-mission-id="${mission.id}">
          ${missionPreviewMarkup(mission)}
          <span class="document-title">${escapeHtml(mission.title)}</span>
          ${mission.unread ? '<span class="mission-unread-dot" aria-label="New mission"></span>' : ""}
        </button>
      `).join("")}
    </div>
  `;
}

function completedMissionMarkup() {
  if (!APP.completedMissions.length) {
    return `<div class="mission-empty">No completed mission yet.</div>`;
  }

  const missions = [...APP.completedMissions].sort((a, b) => (b.completedAt || b.createdAt) - (a.completedAt || a.createdAt));

  return `
    <div class="mission-list completed-mission-list">
      ${missions.map((mission) => `
        <button class="mission-card mission-card--completed" type="button" data-completed-mission-id="${mission.id}">
          ${missionPreviewMarkup(mission)}
          <span class="document-title">${escapeHtml(mission.title)}</span>
        </button>
      `).join("")}
    </div>
  `;
}

function missionBodyMarkup(body) {
  return String(body || "").split("\n").map((line) => {
    const trimmed = line.trim();
    if (/^(objective|briefing|hint)$/i.test(trimmed)) {
      return `<strong>${escapeHtml(trimmed)}</strong>`;
    }
    if (/^hint:\s*/i.test(trimmed)) {
      return `<strong>Hint:</strong> ${escapeHtml(trimmed.replace(/^hint:\s*/i, ""))}`;
    }
    return escapeHtml(line);
  }).join("<br>");
}

function missionDetailMarkup(mission, completed = false) {
  return `
    <section class="mission-detail fade-in">
      <div class="mission-detail-head">
        <button class="support-back-button" type="button" data-mission-action="back" aria-label="Back to missions">←</button>
        <h2>${escapeHtml(mission.title)}</h2>
      </div>
      <div class="mission-detail-status">${completed ? "COMPLETED" : "ACTIVE"}</div>
      <div class="mission-detail-body">${missionBodyMarkup(mission.body)}</div>
    </section>
  `;
}

function updateMissionIndicators() {
  const hasUnread = APP.missions.some((mission) => mission.unread);
  APP.missionUnread = hasUnread;
  document.querySelectorAll(".mission-notification-dot").forEach((dot) => {
    dot.classList.toggle("is-visible", hasUnread);
  });
}

function addMission(mission) {
  if (APP.activeCode !== FONZI_CODE) return false;
  if (APP.missions.some((item) => item.id === mission.id) || APP.completedMissions.some((item) => item.id === mission.id)) return false;
  APP.missions.unshift({ ...mission, unread: true, createdAt: mission.createdAt || Date.now() });
  APP.missionUnread = true;
  updateMissionIndicators();
  saveSession();
  if (mission.id === "mission-subject-vault-download") scheduleMissionThreeTipUpdate(APP.missions.find((item) => item.id === mission.id));
  return true;
}

function completeMission(id, { notify = true } = {}) {
  if (APP.completedMissions.some((mission) => mission.id === id)) return false;

  let mission = APP.missions.find((item) => item.id === id);
  if (mission) {
    APP.missions = APP.missions.filter((item) => item.id !== id);
  } else {
    const pending = APP.pendingMissions.find((item) => item.id === id);
    if (pending) {
      mission = pending;
      APP.pendingMissions = APP.pendingMissions.filter((item) => item.id !== id);
    }
  }

  if (!mission) return false;

  const completed = {
    ...mission,
    unread: false,
    completedAt: Date.now(),
  };
  APP.completedMissions.unshift(completed);
  APP.missionUnread = APP.missions.some((item) => item.unread);
  updateMissionIndicators();
  saveSession();

  if (notify) {
    showToast("Mission completed", `${completed.title} has been completed.`, () => openCompletedMissionFromNotification(completed.id));
  }

  if (APP.currentView === "mission") renderView("mission");
  return true;
}

function scheduleMission(mission, dueAt = Date.now() + 5000) {
  if (APP.activeCode !== FONZI_CODE) return;
  const scheduledForCode = APP.activeCode;
  if (
    APP.missions.some((item) => item.id === mission.id) ||
    APP.completedMissions.some((item) => item.id === mission.id)
  ) return;
  const existing = APP.pendingMissions.find((item) => item.id === mission.id);
  if (!existing) {
    APP.pendingMissions.push({ ...mission, dueAt });
    saveSession();
  }
  const delay = Math.max(0, dueAt - Date.now());
  window.setTimeout(() => {
    if (APP.activeCode !== scheduledForCode) return;
    APP.pendingMissions = APP.pendingMissions.filter((item) => item.id !== mission.id);
    const added = addMission(mission);
    if (added) {
      showToast("New mission", `${mission.title} has been issued.`, () => openMissionFromNotification(mission.id));
    }
  }, delay);
}

function resumePendingMissions() {
  if (!APP.pendingMissions.length) return;
  [...APP.pendingMissions].forEach((mission) => scheduleMission(mission, mission.dueAt));
}

function hasSecurityCodeSupportBeenSent() {
  return APP.activeCode === FONZI_CODE && APP.supportSent.some((message) => message.subject === "Security Code Support");
}

function hasSecurityCodeSupportBeenSentBefore(deadline) {
  return APP.activeCode === FONZI_CODE && APP.supportSent.some((message) =>
    message.subject === "Security Code Support" && Number(message.createdAt || 0) < deadline
  );
}

function applyMissionThreeTip(mission) {
  const current = APP.missions.find((item) => item.id === mission.id);
  if (!current || current.tipAdded || current.tipSuppressed) return;
  if (current.tipDueAt && hasSecurityCodeSupportBeenSentBefore(current.tipDueAt)) {
    current.tipSuppressed = true;
    current.tipDueAt = null;
    saveSession();
    return;
  }

  current.body += "\n\nHint: Ask for clue(s) through an email to the designated support personnel.";
  current.tipAdded = true;
  current.tipDueAt = null;
  saveSession();
  if (APP.currentView === "mission" && document.querySelector(".mission-detail")) {
    renderView("mission", current.id);
  }
  showToast("Mission updated", "A new hint has been added to Mission 3.", () => openMissionFromNotification(current.id));
}

function scheduleMissionThreeTipUpdate(mission) {
  if (!mission || mission.tipAdded || mission.tipSuppressed || !mission.tipDueAt) return;
  if (hasSecurityCodeSupportBeenSentBefore(mission.tipDueAt)) {
    mission.tipSuppressed = true;
    mission.tipDueAt = null;
    saveSession();
    return;
  }

  const delay = Math.max(0, mission.tipDueAt - Date.now());
  window.setTimeout(() => {
    if (APP.activeCode !== FONZI_CODE) return;
    const current = APP.missions.find((item) => item.id === "mission-subject-vault-download");
    if (!current || current.tipAdded || current.tipSuppressed) return;
    applyMissionThreeTip(current);
  }, delay);
}

function resumePendingMissionThreeTip() {
  if (APP.activeCode !== FONZI_CODE) return;
  const mission = APP.missions.find((item) => item.id === "mission-subject-vault-download");
  if (mission) scheduleMissionThreeTipUpdate(mission);
}

function issueMissionThree() {
  const alreadyIssued = APP.missions.some((mission) => mission.id === "mission-subject-vault-download")
    || APP.completedMissions.some((mission) => mission.id === "mission-subject-vault-download");
  if (alreadyIssued) return;

  const supportAlreadySent = hasSecurityCodeSupportBeenSent();
  const mission = {
    id: "mission-subject-vault-download",
    title: "Mission 3",
    body: `Objective\nFind a way to log in to the subject's personal vault and download the secret note.\n\nBriefing\nAccess the subject's personal vault using the appropriate credentials. Once inside, locate the designated secret-note file and download it. Both vault access and a successful file download are required to complete this mission.\n\nAfter downloading the file, return to your own personal vault.`,
    tipDueAt: supportAlreadySent ? null : Date.now() + 60 * 1000,
    tipSuppressed: supportAlreadySent,
    tipAdded: false,
  };

  const added = addMission(mission);
  if (added) {
    showToast("New mission", "Mission 3 has been issued.", () => openMissionFromNotification(mission.id));
  }
  checkMissionThreeCompletion();
}

function issueMissionFourAfterReturn() {
  if (APP.activeCode !== FONZI_CODE) return false;
  const progress = readMissionThreeGlobalProgress();
  if (!progress.subjectVaultAccessed || !progress.secretNoteDownloaded) return false;

  // Mission 3 must be completed in Fonzi's saved progress before Mission 4 is issued.
  if (!APP.completedMissions.some((mission) => mission.id === "mission-subject-vault-download")) {
    completeMission("mission-subject-vault-download", { notify: false });
  }
  if (!APP.completedMissions.some((mission) => mission.id === "mission-subject-vault-download")) return false;
  if (APP.missions.some((mission) => mission.id === MISSION4_ID)
      || APP.completedMissions.some((mission) => mission.id === MISSION4_ID)) return false;

  const mission = {
    id: MISSION4_ID,
    title: "Mission 4",
    body: `Objective\nFind a way to open the secret note that was just found.\n\nHint: If you're stuck, ask for help by emailing the supporter.`,
  };
  const added = addMission(mission);
  if (added) {
    showToast("New mission", "Mission 4 has been issued.", () => openMissionFromNotification(MISSION4_ID));
  }
  return added;
}

function readMissionThreeGlobalProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(MISSION3_GLOBAL_KEY) || "{}");
    return {
      subjectVaultAccessed: Boolean(value.subjectVaultAccessed),
      secretNoteDownloaded: Boolean(value.secretNoteDownloaded),
    };
  } catch (error) {
    return { subjectVaultAccessed: false, secretNoteDownloaded: false };
  }
}

function recordMissionThreeGlobalMilestone(key) {
  const progress = readMissionThreeGlobalProgress();
  progress[key] = true;
  localStorage.setItem(MISSION3_GLOBAL_KEY, JSON.stringify(progress));
  checkMissionThreeCompletion();
}

function completeSavedFonziMissionThree() {
  const state = loadProgress(FONZI_CODE);
  if (!state || !Array.isArray(state.missions) || !Array.isArray(state.completedMissions)) return false;
  if (state.completedMissions.some((mission) => mission.id === "mission-subject-vault-download")) return false;
  const index = state.missions.findIndex((mission) => mission.id === "mission-subject-vault-download");
  if (index < 0) return false;

  const [mission] = state.missions.splice(index, 1);
  state.completedMissions.unshift({ ...mission, unread: false, completedAt: Date.now() });
  state.missionUnread = state.missions.some((item) => item.unread);
  localStorage.setItem(progressStorageKey(FONZI_CODE), JSON.stringify(state));
  return true;
}

function checkMissionThreeCompletion() {
  const progress = readMissionThreeGlobalProgress();
  if (!progress.subjectVaultAccessed || !progress.secretNoteDownloaded) return;

  if (APP.activeCode === FONZI_CODE) {
    completeMission("mission-subject-vault-download");
    return;
  }

  if (completeSavedFonziMissionThree()) {
    showToast("Mission completed", "Mission 3 has been completed. Both required conditions have been met.");
  }
}

function downloadSecretNote() {
  if (APP.activeCode !== SUBJECT_CODE) return;

  // The file is present in the Protected Vault from the beginning. A download
  // made before Mission 3 is released is allowed, but does not count toward it.
  const countsTowardMissionThree = isMissionThreeReleased();

  // The actual PDF is AES-256 encrypted. The browser downloads the original
  // encrypted bytes; the recipient must enter the subject's security code
  // when opening it in a PDF reader.
  const link = document.createElement("a");
  link.href = "secret-note.pdf";
  link.download = SECRET_NOTE_DOWNLOAD_NAME;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();

  // The secret note is intentionally confined to Protected Vault. Do not add
  // a Recently card or expose it in the ordinary Document/Home listings.
  APP.recentlyOpened = APP.recentlyOpened.filter((item) => item.id !== "secret-note-download");
  saveSession();
  if (countsTowardMissionThree) {
    recordMissionThreeGlobalMilestone("secretNoteDownloaded");
  }
}

function openMissionFromNotification(id) {
  const mission = APP.missions.find((item) => item.id === id);
  if (!mission) return;
  mission.unread = false;
  APP.missionUnread = APP.missions.some((item) => item.unread);
  updateMissionIndicators();
  APP.currentView = "mission";
  toggleSidebar(false);
  renderView("mission", id);
  saveSession();
}

function openCompletedMissionFromNotification(id) {
  const mission = APP.completedMissions.find((item) => item.id === id);
  if (!mission) return;
  APP.currentView = "mission";
  toggleSidebar(false);
  renderView("mission", id);
  saveSession();
}

function bindMissions() {
  document.querySelectorAll("[data-mission-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const mission = APP.missions.find((item) => item.id === button.dataset.missionId);
      if (!mission) return;
      mission.unread = false;
      APP.missionUnread = APP.missions.some((item) => item.unread);
      updateMissionIndicators();
      renderView("mission", mission.id);
      saveSession();
    });
  });

  document.querySelectorAll("[data-completed-mission-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const mission = APP.completedMissions.find((item) => item.id === button.dataset.completedMissionId);
      if (!mission) return;
      renderView("mission", mission.id);
      saveSession();
    });
  });

  document.querySelectorAll('[data-mission-action="back"]').forEach((button) => {
    button.addEventListener("click", () => {
      renderView("mission");
    });
  });
}

function progressStorageKey(code = APP.activeCode) {
  return `${PROGRESS_KEY_PREFIX}${code || ""}`;
}

function buildState() {
  return {
    activeCode: APP.activeCode,
    currentView: APP.currentView,
    selectedDocument: APP.selectedDocument,
    recentlyOpened: APP.recentlyOpened,
    supportSent: APP.supportSent,
    supportReplies: APP.supportReplies,
    supportRecipient: APP.supportRecipient,
    supportSelectedSubject: APP.supportSelectedSubject,
    achievements: APP.achievements,
    missions: APP.missions,
    completedMissions: APP.completedMissions,
    missionUnread: APP.missionUnread,
    pendingReplies: APP.pendingReplies,
    pendingMissions: APP.pendingMissions,
    subjectFileReleased: APP.subjectFileReleased,
    subjectFileOpened: APP.subjectFileOpened,
    userDocuments: APP.userDocuments,
    readReceivedMessageIds: APP.readReceivedMessageIds,
  };
}

function applyState(state, { restoreView = true } = {}) {
  APP.activeCode = state.activeCode;
  APP.portal = PORTALS[state.activeCode];
  APP.currentView = restoreView ? (state.currentView || "home") : "home";
  APP.selectedDocument = state.selectedDocument || null;
  APP.recentlyOpened = Array.isArray(state.recentlyOpened) ? state.recentlyOpened : [];
  APP.supportSent = Array.isArray(state.supportSent) ? state.supportSent : [];
  APP.supportReplies = Array.isArray(state.supportReplies) ? state.supportReplies : [];
  APP.supportRecipient = state.supportRecipient || "";
  APP.supportSelectedSubject = state.supportSelectedSubject || null;
  APP.achievements = Array.isArray(state.achievements) ? state.achievements : [];
  APP.missions = Array.isArray(state.missions) ? state.missions : [];
  APP.completedMissions = Array.isArray(state.completedMissions) ? state.completedMissions : [];
  APP.missionUnread = Boolean(state.missionUnread);
  APP.pendingReplies = Array.isArray(state.pendingReplies) ? state.pendingReplies : [];
  APP.pendingMissions = Array.isArray(state.pendingMissions) ? state.pendingMissions : [];
  APP.subjectFileReleased = Boolean(state.subjectFileReleased);
  APP.subjectFileOpened = Boolean(state.subjectFileOpened);
  APP.userDocuments = Array.isArray(state.userDocuments) ? state.userDocuments : [];
  APP.readReceivedMessageIds = Array.isArray(state.readReceivedMessageIds) ? state.readReceivedMessageIds : [];
  APP.openDocumentId = null;
  APP.supportView = "inbox";
  APP.documentSubview = "list";
  APP.documentMenuOpen = false;
  APP.editingDocumentId = null;
  APP.draftCoverId = null;
  APP.vaultUnlocked = false;

  if (APP.activeCode === FONZI_CODE) {
    [...APP.missions, ...APP.completedMissions].forEach((mission) => {
      mission.body = String(mission.body || "").replace(/\bTip:/g, "Hint:").replace(/^Tip$/gm, "Hint");
      if (mission.id === "mission-subject-vault-download" && !mission.tipAdded && !mission.tipSuppressed && mission.tipDueAt) {
        const oneMinuteDeadline = Number(mission.createdAt || mission.tipDueAt - 5 * 60 * 1000) + 60 * 1000;
        mission.tipDueAt = Math.min(Number(mission.tipDueAt), oneMinuteDeadline);
      }
    });
  }
  if (APP.activeCode === SUBJECT_CODE) {
    APP.missions = [];
    APP.completedMissions = [];
    APP.pendingMissions = [];
    APP.missionUnread = false;
    APP.supportRecipient = "";
    // The Shu portal has no Welcome Note or externally listed secret-note file.
    // Remove legacy recent entries from previous builds as well.
    APP.recentlyOpened = APP.recentlyOpened.filter((item) =>
      item && !["welcome", "personnel", "secret-note-download", "subject-file"].includes(item.id)
    );
    if (["welcome", "personnel", "secret-note-download", "subject-file"].includes(APP.selectedDocument)) {
      APP.selectedDocument = null;
    }
  }

  // Migrate v17's automatically issued placeholder mission: it should only exist
  // once the First Contact reply has actually been opened.
  if (APP.activeCode === FONZI_CODE) {
    const firstContactReply = APP.supportReplies.find((reply) => reply.sourceSubject === "First Contact" || /^re:\s*first contact$/i.test(String(reply.subject || "")));
    const hasOpenedReply = Boolean(firstContactReply && !firstContactReply.unread);
    const oldMission = APP.missions.find((mission) => mission.id === "mission-first-contact-reply");
    if (!hasOpenedReply) {
      APP.missions = APP.missions.filter((mission) => mission.id !== "mission-first-contact-reply");
      APP.pendingMissions = APP.pendingMissions.filter((mission) => mission.id !== "mission-first-contact-reply");
    } else {
      unlockSubjectPersonnelFile({ notify: false });
    }
  }
}

function saveSession() {
  if (!APP.activeCode) return;
  const state = buildState();
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
  localStorage.setItem(progressStorageKey(), JSON.stringify(state));
}

function loadProgress(code) {
  try {
    const raw = localStorage.getItem(progressStorageKey(code));
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!PORTALS[state.activeCode]) return null;
    return state;
  } catch (error) {
    return null;
  }
}

function restoreSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const state = JSON.parse(raw);
    if (!PORTALS[state.activeCode]) return false;
    const persisted = loadProgress(state.activeCode) || state;
    applyState(persisted);
    return true;
  } catch (error) {
    sessionStorage.removeItem(SESSION_KEY);
    return false;
  }
}

function renderView(view, missionId = null) {
  APP.documentMenuOpen = false;
  if (view === "mission" && APP.portal.name === "Shu") view = "home";
  APP.currentView = view;
  setActiveNavigation(view);
  syncPortalNavigation();
  updateMissionIndicators();

  if (view === "home") {
    const plus = documentPlusButtonMarkup();
    pageContent.innerHTML = `
      <section class="home-page fade-in">
        <h1 class="page-title">Recently</h1>
        <section class="recently" aria-label="Recently opened documents">${renderRecently()}</section>
        <section class="documents-section" aria-label="Documents">
          <div class="document-section-heading"><h2 class="page-title">Document</h2>${plus}</div>
          ${documentQuickMenuMarkup()}
          ${documentsMarkup()}
        </section>
      </section>`;
    bindDocumentCards();
    return;
  }

  if (view === "document") {
    if (APP.portal.name === "Fonzi" && isMissionFourAvailable() && APP.documentSubview === "secret-note-gate") {
      pageContent.innerHTML = fonziSecretNoteGateMarkup();
      bindDocumentActions();
      return;
    }
    if (APP.portal.name === "Fonzi" && isMissionFourAvailable() && APP.documentSubview === "secret-note-opened") {
      pageContent.innerHTML = fonziSecretNoteOpenedMarkup();
      bindDocumentActions();
      return;
    }
    if (APP.portal.name === "Shu" && APP.documentSubview === "composer") {
      pageContent.innerHTML = newDocumentComposerMarkup();
      bindDocumentActions();
      hydrateDocumentMedia(pageContent);
      return;
    }
    if (APP.portal.name === "Shu" && APP.documentSubview.startsWith("view:")) {
      const doc = userDocumentById(APP.documentSubview.slice(5));
      if (!doc) APP.documentSubview = "list";
      else {
        pageContent.innerHTML = userDocumentDetailMarkup(doc);
        bindDocumentActions();
        hydrateDocumentMedia(pageContent);
        return;
      }
    }
    if (APP.portal.name === "Shu" && (APP.documentSubview === "vault" || APP.documentSubview === "vault-open")) {
      pageContent.innerHTML = APP.documentSubview === "vault" ? protectedVaultMarkup() : protectedVaultMarkup();
      bindDocumentActions();
      hydrateDocumentMedia(pageContent);
      return;
    }
    const heading = APP.portal.name === "Shu" ? `<div class="document-section-heading"><h1 class="page-title">Document</h1>${documentPlusButtonMarkup()}</div>${documentQuickMenuMarkup()}` : `<h1 class="page-title">Document</h1>`;
    pageContent.innerHTML = `<section class="document-page fade-in">${heading}<div class="documents-grid documents-grid--document-page">${APP.portal.name === "Shu" ? shuDocumentCardsMarkup() : fonziDocumentCardsMarkup()}</div></section>`;
    bindDocumentCards();
    return;
  }

  if (view === "support") {
    pageContent.innerHTML = supportViewMarkup();
    bindSupport();
    return;
  }

  if (view === "mission") {
    const selectedMission = missionId ? APP.missions.find((mission) => mission.id === missionId) : null;
    const selectedCompletedMission = missionId ? APP.completedMissions.find((mission) => mission.id === missionId) : null;

    if (selectedMission) {
      selectedMission.unread = false;
      APP.missionUnread = APP.missions.some((mission) => mission.unread);
      pageContent.innerHTML = missionDetailMarkup(selectedMission, false);
    } else if (selectedCompletedMission) {
      pageContent.innerHTML = missionDetailMarkup(selectedCompletedMission, true);
    } else {
      pageContent.innerHTML = `
        <section class="mission-page fade-in">
          <h1 class="page-title">Mission</h1>
          <section class="mission-section" aria-label="Active missions">
            ${missionMarkup()}
          </section>
          <section class="documents-section completed-mission-section" aria-label="Completed missions">
            <h2 class="page-title">Completed Mission</h2>
            ${completedMissionMarkup()}
          </section>
        </section>
      `;
    }
    bindMissions();
    saveSession();
    return;
  }

  pageContent.innerHTML = `
    <section class="mission-page fade-in">
      <h1 class="page-title">Mission</h1>
      <section class="mission-section" aria-label="Active missions">
        ${missionMarkup()}
      </section>
      <section class="documents-section completed-mission-section" aria-label="Completed missions">
        <h2 class="page-title">Completed Mission</h2>
        ${completedMissionMarkup()}
      </section>
    </section>
  `;
  bindMissions();
}

function openDocument(documentId) {
  let title = "";
  let source = "";
  let downloadName = "";
  let downloadHref = "";

  if (documentId === "welcome") {
    title = `Welcome, ${APP.portal.name}`;
    source = "welcome-note.pdf#page=1&zoom=page-fit";
    downloadName = `Welcome, ${APP.portal.name}.pdf`;
    downloadHref = "welcome-note.pdf";
  } else if (documentId === profileId()) {
    title = APP.portal.name === "Shu" ? "Personnel Profile" : profileTitle();
    if (APP.portal.name === "Shu") {
      source = "subject-personnel-file.pdf#page=1&zoom=page-fit";
      downloadName = "Personnel Profile.pdf";
      downloadHref = "subject-personnel-file.pdf";
    } else {
      source = "personnel-profile.pdf#page=1&zoom=page-fit";
      downloadName = "Personnel Profile.pdf";
      downloadHref = "personnel-profile-download.pdf";
    }
  } else if (documentId === "subject-file" && APP.portal.name === "Fonzi" && APP.subjectFileReleased) {
    title = "Subject's Personnel File";
    source = "subject-personnel-file.pdf#page=1&zoom=page-fit";
    downloadName = "Personnel Profile - Shu.pdf";
    downloadHref = "subject-personnel-file.pdf";
  } else {
    return;
  }

  recordRecentlyOpened(documentId);
  if (documentId === "welcome" && APP.activeCode === FONZI_CODE) {
    scheduleMission({
      id: "mission-welcome",
      title: "Mission 1",
      body: `Objective\nFind a way to contact the designated support personnel.\n\nBriefing\nThe vault does not provide an obvious contact route. Review the available sections, locate an authorized communication channel, and establish contact with the person responsible for support.\n\nOnce your message has been sent, remain available for a response. Further instructions will be provided through the vault.\n\nHint: Remember the email address that sent you the Offer of Employment together with your Personnel File.`,
    }, Date.now() + 5000);
  }
  APP.openDocumentId = documentId;
  if (documentId === "subject-file") {
    APP.subjectFileOpened = true;
    saveSession();
  }

  document.getElementById("document-modal-title").textContent = title;
  const frame = document.getElementById("document-frame");
  frame.title = title;
  frame.removeAttribute("srcdoc");
  frame.src = source;

  const download = document.getElementById("document-download");
  download.hidden = !downloadHref;
  if (downloadHref) {
    download.href = downloadHref;
    download.download = downloadName;
  }

  documentModal.classList.add("is-open");
  documentModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("document-modal-open");
  window.setTimeout(() => documentClose.focus(), 80);
}

function closePersonnelProfile() {
  const closedDocumentId = APP.openDocumentId;
  APP.openDocumentId = null;
  documentModal.classList.remove("is-open");
  documentModal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("document-modal-open");
  document.getElementById("document-download").hidden = false;

  if (closedDocumentId === "subject-file" && APP.subjectFileOpened && APP.activeCode === FONZI_CODE) {
    APP.subjectFileOpened = false;
    saveSession();
    if (completeMission("mission-first-contact-reply")) {
      issueMissionThree();
    }
  }

  renderView(APP.currentView);
}

function toggleSidebar(force) {
  const shouldOpen = typeof force === "boolean" ? force : !sidebar.classList.contains("is-open");
  sidebar.classList.toggle("is-open", shouldOpen);
  sidebarBackdrop.classList.toggle("is-visible", shouldOpen);
  document.body.classList.toggle("sidebar-open", shouldOpen);
  sidebar.setAttribute("aria-hidden", String(!shouldOpen));
  menuButton.setAttribute("aria-expanded", String(shouldOpen));
  menuButton.setAttribute("aria-label", shouldOpen ? "Close menu" : "Open menu");
}

securityForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const code = securityInput.value.trim().toUpperCase();
  const portal = PORTALS[code];

  securityStatus.className = "security-status";

  if (!portal) {
    securityStatus.textContent = "Error";
    securityStatus.classList.add("error");
    return;
  }

  if (code === SUBJECT_CODE && isMissionThreeReleased()) {
    recordMissionThreeGlobalMilestone("subjectVaultAccessed");
  }

  const persisted = loadProgress(code);
  if (persisted) {
    applyState(persisted, { restoreView: false });
  } else {
    APP.activeCode = code;
    APP.portal = portal;
    APP.currentView = "home";
    APP.selectedDocument = null;
    APP.recentlyOpened = [];
    APP.supportView = "inbox";
    APP.supportSent = [];
    APP.supportReplies = [];
    APP.supportSelectedSubject = null;
    APP.supportRecipient = "";
    APP.achievements = [];
    APP.missions = [];
    APP.completedMissions = [];
    APP.missionUnread = false;
    APP.pendingReplies = [];
    APP.pendingMissions = [];
    APP.subjectFileReleased = false;
    APP.subjectFileOpened = false;
    APP.openDocumentId = null;
    APP.userDocuments = [];
    APP.readReceivedMessageIds = [];
    APP.documentSubview = "list";
    APP.documentMenuOpen = false;
    APP.editingDocumentId = null;
    APP.draftCoverId = null;
    APP.vaultUnlocked = false;
  }
  if (code === FONZI_CODE) {
    checkMissionThreeCompletion();
    issueMissionFourAfterReturn();
  }
  syncPortalNavigation();
  saveSession();

  securityStatus.textContent = "Authorized";
  securityStatus.classList.add("success");

  window.setTimeout(typeWelcome, 1100);
  resumePendingReplies();
  resumePendingMissions();
  resumePendingMissionThreeTip();
});

securityInput.addEventListener("input", () => {
  securityStatus.textContent = "";
  securityStatus.className = "security-status";
});

allNavigationButtons().forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.view === "support") APP.supportView = "inbox";
    if (button.dataset.view === "mission") {
      APP.missionUnread = false;
      APP.missions.forEach((mission) => { mission.unread = false; });
    }
    renderView(button.dataset.view);
    toggleSidebar(false);
    saveSession();
  });
});

menuButton.addEventListener("click", () => toggleSidebar());
sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));
documentClose.addEventListener("click", closePersonnelProfile);
documentModal.querySelectorAll("[data-close-document]").forEach((element) => {
  element.addEventListener("click", closePersonnelProfile);
});

logoutButton.addEventListener("click", () => {
  toggleSidebar(false);
  if (APP.secretNotePreviewUrl) {
    URL.revokeObjectURL(APP.secretNotePreviewUrl);
    APP.secretNotePreviewUrl = null;
  }
  sessionStorage.removeItem(SESSION_KEY);
  APP.activeCode = null;
  APP.currentView = "home";
  APP.pendingReplies = [];
  beginSecurity();
});

window.addEventListener("storage", (event) => {
  if (event.key !== MISSION3_GLOBAL_KEY || APP.activeCode !== FONZI_CODE) return;
  checkMissionThreeCompletion();
  updateMissionIndicators();
  // If Fonzi's portal is in another tab, issue Mission 4 when that portal is
  // brought back into view rather than while it remains in the background.
  if (document.visibilityState === "visible") {
    const missionFourAdded = issueMissionFourAfterReturn();
    if (missionFourAdded && ["home", "document", "mission"].includes(APP.currentView)) {
      renderView(APP.currentView);
    }
  }
});

window.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || APP.activeCode !== FONZI_CODE) return;
  checkMissionThreeCompletion();
  const missionFourAdded = issueMissionFourAfterReturn();
  updateMissionIndicators();
  if (missionFourAdded && ["home", "document", "mission"].includes(APP.currentView)) {
    renderView(APP.currentView);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (documentModal.classList.contains("is-open")) {
      closePersonnelProfile();
      return;
    }
    if (sidebar.classList.contains("is-open")) {
      toggleSidebar(false);
      return;
    }
    if (APP.currentView === "support" && APP.supportView !== "inbox") {
      APP.supportView = "inbox";
      renderView("support");
    }
  }
});

if (restoreSession()) {
  if (APP.activeCode === FONZI_CODE) {
    checkMissionThreeCompletion();
    issueMissionFourAfterReturn();
  }
  showScreen(screens.main);
  renderView(APP.currentView);
  updateMissionIndicators();
  resumePendingReplies();
  resumePendingMissions();
  resumePendingMissionThreeTip();
} else {
  renderView(APP.currentView);
  startBootSequence();
}
