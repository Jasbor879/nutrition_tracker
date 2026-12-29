
"use strict";

/*
  Hunter System
  Personal data is stored only in this browser's IndexedDB.
  No profile or fitness information is sent to GitHub Pages.
*/

const DB_NAME = "HunterFitnessDB";
const DB_VERSION = 1;
const PROFILE_STORE = "profiles";
const SETTINGS_STORE = "settings";

let db;
let profiles = [];
let activeProfileId = null;
let pendingDeleteId = null;

const $ = id => document.getElementById(id);

function makeId() {
  return "hunter-" + Date.now().toString(36) + "-" +
    Math.random().toString(36).slice(2, 9);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = event => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(PROFILE_STORE)) {
        database.createObjectStore(PROFILE_STORE, { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains(SETTINGS_STORE)) {
        database.createObjectStore(SETTINGS_STORE, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close other tabs using this app and reload."));
  });
}

function storeRequest(storeName, mode, operation) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    let request;

    try {
      request = operation(store);
    } catch (error) {
      reject(error);
      return;
    }

    transaction.oncomplete = () => resolve(request ? request.result : undefined);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error("Database operation failed."));
  });
}

async function readAllProfiles() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PROFILE_STORE, "readonly");
    const request = transaction.objectStore(PROFILE_STORE).getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function readSetting(key) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(SETTINGS_STORE, "readonly");
    const request = transaction.objectStore(SETTINGS_STORE).get(key);

    request.onsuccess = () => resolve(request.result ? request.result.value : null);
    request.onerror = () => reject(request.error);
  });
}

async function saveSetting(key, value) {
  return storeRequest(SETTINGS_STORE, "readwrite", store =>
    store.put({ key, value })
  );
}

async function saveProfile(profile) {
  return storeRequest(PROFILE_STORE, "readwrite", store => store.put(profile));
}

async function deleteProfileRecord(id) {
  return storeRequest(PROFILE_STORE, "readwrite", store => store.delete(id));
}

async function loadApp() {
  try {
    if (!("indexedDB" in window)) throw new Error("IndexedDB is unavailable in this browser.");

    db = await openDatabase();

    // Request persistent storage where supported.
    if (navigator.storage && navigator.storage.persist) {
      try { await navigator.storage.persist(); } catch (_) {}
    }

    profiles = await readAllProfiles();
    activeProfileId = await readSetting("activeProfileId");

    // If the saved active profile no longer exists, select the first available one.
    if (!profiles.some(profile => profile.id === activeProfileId)) {
      activeProfileId = profiles.length ? profiles[0].id : null;
      await saveSetting("activeProfileId", activeProfileId);
    }

    $("storageStatus").textContent = "LOCAL DEVICE";
    $("storageDescription").textContent =
      "Profiles are saved in this browser's local database. Other devices have separate storage.";

    renderDashboard();
  } catch (error) {
    console.error(error);
    $("storageStatus").textContent = "STORAGE ERROR";
    $("storageDescription").textContent = error.message;
    alert("The local database could not be opened. Your existing data has not been intentionally deleted.");
  }
}

function getActiveProfile() {
  return profiles.find(profile => profile.id === activeProfileId) || null;
}

function getHunterStats(xp = 0) {
  const totalXp = Math.max(0, Number(xp) || 0);
  const level = Math.floor(totalXp / 100) + 1;
  const currentLevelXp = totalXp % 100;

  let rank = "E-RANK";
  if (level >= 51) rank = "S-RANK";
  else if (level >= 36) rank = "A-RANK";
  else if (level >= 21) rank = "B-RANK";
  else if (level >= 11) rank = "C-RANK";
  else if (level >= 6) rank = "D-RANK";

  return { rank, level, currentLevelXp };
}

function renderDashboard() {
  const profile = getActiveProfile();
  const empty = !profile;

  $("emptyPrompt").hidden = !empty;
  $("profileName").textContent = profile ? profile.name : "No profile selected";
  $("profileGoal").textContent = profile
    ? (profile.goals || []).join(" · ") || "No goals selected"
    : "Create a profile to begin";
  $("profileAvatar").textContent = profile
    ? profile.name.trim().charAt(0).toUpperCase()
    : "?";

  const stats = getHunterStats(profile ? profile.xp : 0);
  $("hunterRank").textContent = stats.rank;
  $("hunterLevel").textContent = String(stats.level).padStart(2, "0");
  $("xpText").textContent = `${stats.currentLevelXp} / 100 XP`;
  $("xpBar").style.width = `${stats.currentLevelXp}%`;

  const attributes = profile && profile.attributes ? profile.attributes : {};
  $("strengthStat").textContent = String(attributes.strength || 1).padStart(2, "0");
  $("enduranceStat").textContent = String(attributes.endurance || 1).padStart(2, "0");
  $("disciplineStat").textContent = String(attributes.discipline || 1).padStart(2, "0");
  $("mobilityStat").textContent = String(attributes.mobility || 1).padStart(2, "0");

  $("calorieTarget").textContent = profile && profile.calorieTarget
    ? Number(profile.calorieTarget).toLocaleString()
    : "—";
  $("proteinTarget").textContent = profile && profile.proteinTarget
    ? Number(profile.proteinTarget).toLocaleString()
    : "—";

  $("goalList").innerHTML = "";
  if (profile && Array.isArray(profile.goals)) {
    profile.goals.forEach(goal => {
      const chip = document.createElement("span");
      chip.className = "goal-chip";
      chip.textContent = goal;
      $("goalList").appendChild(chip);
    });
  }
}

function openProfileDialog(profile = null) {
  $("profileForm").reset();
  $("editingProfileId").value = profile ? profile.id : "";
  $("profileDialogTitle").textContent = profile ? "Edit profile" : "Create profile";

  if (profile) {
    $("profileNameInput").value = profile.name || "";
    $("profileAge").value = profile.age || "";
    $("profileHeight").value = profile.height || "";
    $("profileWeight").value = profile.weight || "";
    $("profileCalories").value = profile.calorieTarget || "";
    $("profileProtein").value = profile.proteinTarget || "";

    document.querySelectorAll('input[name="profileGoals"]').forEach(input => {
      input.checked = (profile.goals || []).includes(input.value);
    });
  }

  $("profileDialog").showModal();
}

async function handleProfileSubmit(event) {
  event.preventDefault();

  const editingId = $("editingProfileId").value;
  const previous = profiles.find(profile => profile.id === editingId);

  const goals = [...document.querySelectorAll('input[name="profileGoals"]:checked')]
    .map(input => input.value);

  const profile = {
    ...(previous || {}),
    id: previous ? previous.id : makeId(),
    name: $("profileNameInput").value.trim(),
    age: Number($("profileAge").value),
    height: Number($("profileHeight").value),
    weight: Number($("profileWeight").value),
    calorieTarget: Number($("profileCalories").value) || 0,
    proteinTarget: Number($("profileProtein").value) || 0,
    goals,
    xp: previous ? (Number(previous.xp) || 0) : 0,
    attributes: previous && previous.attributes
      ? previous.attributes
      : { strength: 1, endurance: 1, discipline: 1, mobility: 1 },
    createdAt: previous ? previous.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    await saveProfile(profile);
    profiles = await readAllProfiles();
    activeProfileId = profile.id;
    await saveSetting("activeProfileId", activeProfileId);
    $("profileDialog").close();
    $("profilesDialog").close();
    renderDashboard();
  } catch (error) {
    console.error(error);
    alert("Could not save this profile. Please try again.");
  }
}

function renderProfileList() {
  const list = $("profileList");
  list.innerHTML = "";

  if (!profiles.length) {
    const message = document.createElement("p");
    message.className = "small-note";
    message.textContent = "No profiles have been created on this device.";
    list.appendChild(message);
    return;
  }

  profiles.forEach(profile => {
    const entry = document.createElement("div");
    entry.className = "profile-entry" +
      (profile.id === activeProfileId ? " selected" : "");

    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = profile.name;
    const meta = document.createElement("small");
    meta.textContent = (profile.goals || []).join(" · ") || "No goals selected";
    details.append(name, meta);

    const actions = document.createElement("div");
    actions.className = "profile-actions";

    const selectButton = document.createElement("button");
    selectButton.className = "secondary-btn";
    selectButton.textContent = profile.id === activeProfileId ? "ACTIVE" : "SELECT";
    selectButton.addEventListener("click", () => selectProfile(profile.id));

    const editButton = document.createElement("button");
    editButton.className = "secondary-btn";
    editButton.textContent = "EDIT";
    editButton.addEventListener("click", () => openProfileDialog(profile));

    const deleteButton = document.createElement("button");
    deleteButton.className = "danger-btn";
    deleteButton.textContent = "DELETE";
    deleteButton.addEventListener("click", () => askDeleteProfile(profile.id));

    actions.append(selectButton, editButton, deleteButton);
    entry.append(details, actions);
    list.appendChild(entry);
  });
}

async function selectProfile(id) {
  activeProfileId = id;
  await saveSetting("activeProfileId", id);
  renderDashboard();
  renderProfileList();
}

function askDeleteProfile(id) {
  const profile = profiles.find(item => item.id === id);
  if (!profile) return;

  pendingDeleteId = id;
  $("confirmMessage").textContent =
    `Delete "${profile.name}" and its profile record from this device? This cannot be undone.`;
  $("confirmDialog").showModal();
}

async function confirmDeleteProfile() {
  if (!pendingDeleteId) return;

  try {
    await deleteProfileRecord(pendingDeleteId);
    profiles = await readAllProfiles();

    if (activeProfileId === pendingDeleteId) {
      activeProfileId = profiles.length ? profiles[0].id : null;
      await saveSetting("activeProfileId", activeProfileId);
    }

    pendingDeleteId = null;
    $("confirmDialog").close();
    renderProfileList();
    renderDashboard();
  } catch (error) {
    console.error(error);
    alert("Profile could not be deleted.");
  }
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });
}

async function exportBackup() {
  try {
    const backup = {
      app: "Hunter System",
      version: 1,
      exportedAt: new Date().toISOString(),
      profiles,
      activeProfileId
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hunter-system-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    $("backupStatus").textContent = "Backup exported. Store it somewhere safe.";
  } catch (error) {
    console.error(error);
    alert("Backup export failed.");
  }
}

async function importBackup(file) {
  if (!file) return;

  try {
    const content = await file.text();
    const backup = JSON.parse(content);

    if (!backup || !Array.isArray(backup.profiles)) {
      throw new Error("This file is not a valid Hunter System backup.");
    }

    const validProfiles = backup.profiles.filter(profile =>
      profile && typeof profile.id === "string" &&
      typeof profile.name === "string"
    );

    if (!confirm(`Import ${validProfiles.length} profile(s)? Existing profiles with matching IDs will be replaced.`)) {
      return;
    }

    for (const profile of validProfiles) {
      await saveProfile(profile);
    }

    profiles = await readAllProfiles();

    if (profiles.some(profile => profile.id === backup.activeProfileId)) {
      activeProfileId = backup.activeProfileId;
    } else if (!profiles.some(profile => profile.id === activeProfileId)) {
      activeProfileId = profiles.length ? profiles[0].id : null;
    }

    await saveSetting("activeProfileId", activeProfileId);
    renderDashboard();
    $("backupStatus").textContent = "Backup imported successfully.";
  } catch (error) {
    console.error(error);
    alert("Could not import backup: " + error.message);
  }
}

async function clearAllLocalData() {
  const confirmed = confirm(
    "This will permanently delete every Hunter profile stored in this browser on this device. Export a backup first. Continue?"
  );
  if (!confirmed) return;

  try {
    await storeRequest(PROFILE_STORE, "readwrite", store => store.clear());
    profiles = [];
    activeProfileId = null;
    await saveSetting("activeProfileId", null);
    renderDashboard();
    $("backupStatus").textContent = "All local profiles deleted.";
  } catch (error) {
    console.error(error);
    alert("Could not clear local data.");
  }
}

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
  });

  $("manageProfilesBtn").addEventListener("click", () => {
    renderProfileList();
    $("profilesDialog").showModal();
  });

  $("settingsProfilesBtn").addEventListener("click", () => {
    renderProfileList();
    $("profilesDialog").showModal();
  });

  $("createFirstProfile").addEventListener("click", () => openProfileDialog());
  $("addProfileBtn").addEventListener("click", () => openProfileDialog());

  $("closeProfileDialog").addEventListener("click", () => $("profileDialog").close());
  $("cancelProfileBtn").addEventListener("click", () => $("profileDialog").close());
  $("closeProfilesDialog").addEventListener("click", () => $("profilesDialog").close());

  $("profileForm").addEventListener("submit", handleProfileSubmit);
  $("cancelDeleteBtn").addEventListener("click", () => {
    pendingDeleteId = null;
    $("confirmDialog").close();
  });
  $("confirmDeleteBtn").addEventListener("click", confirmDeleteProfile);

  $("exportBackupBtn").addEventListener("click", exportBackup);
  $("importBackupInput").addEventListener("change", event => {
    importBackup(event.target.files[0]);
    event.target.value = "";
  });
  $("clearAllDataBtn").addEventListener("click", clearAllLocalData);
}

async function registerServiceWorker() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch (error) {
      console.warn("Service worker registration failed:", error);
    }
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  bindEvents();
  await loadApp();
  registerServiceWorker();
});
