
/* =========================================
   HUNTER FITNESS SYSTEM
   Local-first application
========================================= */

const DB_NAME = "HunterFitnessDB";
const DB_VERSION = 1;

let db = null;
let storageMode = "indexedDB";
let profiles = [];
let activeProfileId = null;


/* =========================================
   DATABASE
========================================= */

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const database = request.result;

            if (!database.objectStoreNames.contains("profiles")) {
                database.createObjectStore("profiles", {
                    keyPath: "id"
                });
            }

            if (!database.objectStoreNames.contains("settings")) {
                database.createObjectStore("settings", {
                    keyPath: "key"
                });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


function dbRequest(storeName, mode, operation) {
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

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}


async function saveProfile(profile) {
    if (storageMode === "indexedDB") {
        await dbRequest("profiles", "readwrite",
            store => store.put(profile)
        );
    } else {
        const saved = JSON.parse(
            localStorage.getItem("hunterProfiles") || "[]"
        );

        const index = saved.findIndex(item => item.id === profile.id);

        if (index >= 0) {
            saved[index] = profile;
        } else {
            saved.push(profile);
        }

        localStorage.setItem("hunterProfiles", JSON.stringify(saved));
    }
}


async function saveActiveProfile() {
    if (storageMode === "indexedDB") {
        await dbRequest("settings", "readwrite",
            store => store.put({
                key: "activeProfileId",
                value: activeProfileId
            })
        );
    } else {
        localStorage.setItem("hunterActiveProfileId", activeProfileId || "");
    }
}


/* =========================================
   LOAD EXISTING DATA
========================================= */

async function initialiseStorage() {
    try {
        db = await openDatabase();

        profiles = await dbRequest(
            "profiles",
            "readonly",
            store => store.getAll()
        );

        const savedActive = await dbRequest(
            "settings",
            "readonly",
            store => store.get("activeProfileId")
        );

        activeProfileId = savedActive?.value || null;

        // Migrate profiles from the earlier app version.
        if (profiles.length === 0) {
            const oldProfiles = JSON.parse(
                localStorage.getItem("fitnessProfiles") || "[]"
            );

            for (const old of oldProfiles) {
                const migrated = {
                    id: old.id || crypto.randomUUID(),
                    name: old.name || "Hunter",
                    proteinTarget: Number(old.proteinTarget) || 130,
                    calorieTarget: Number(old.calorieTarget) || 2000,
                    goals: Array.isArray(old.goals)
                        ? old.goals
                        : old.goal
                            ? [old.goal]
                            : ["general-fitness"],
                    xp: Number(old.xp) || 0,
                    createdAt: old.createdAt || new Date().toISOString()
                };

                await saveProfile(migrated);
                profiles.push(migrated);
            }

            const oldActive = localStorage.getItem("activeProfileId");

            if (oldActive && profiles.some(p => p.id === oldActive)) {
                activeProfileId = oldActive;
                await saveActiveProfile();
            }
        }

        // Clean up old local profile copies after migration.
        localStorage.removeItem("fitnessProfiles");
        localStorage.removeItem("activeProfileId");

    } catch (error) {
        console.error("IndexedDB unavailable:", error);

        storageMode = "localStorage";

        try {
            profiles = JSON.parse(
                localStorage.getItem("hunterProfiles") || "[]"
            );

            activeProfileId =
                localStorage.getItem("hunterActiveProfileId") || null;

        } catch {
            profiles = [];
            activeProfileId = null;
        }

        showToast("Using browser fallback storage.");
    }

    if (
        activeProfileId &&
        !profiles.some(profile => profile.id === activeProfileId)
    ) {
        activeProfileId = null;
    }

    if (!activeProfileId && profiles.length > 0) {
        activeProfileId = profiles[0].id;
        await saveActiveProfile();
    }

    refreshApp();
}


/* =========================================
   PROFILE HELPERS
========================================= */

function getActiveProfile() {
    return profiles.find(
        profile => profile.id === activeProfileId
    ) || null;
}


function getSelectedGoals(prefix) {
    return Array.from(
        document.querySelectorAll(
            `input[name="${prefix}-goals"]:checked`
        )
    ).map(input => input.value);
}


function setSelectedGoals(prefix, goals) {
    document.querySelectorAll(
        `input[name="${prefix}-goals"]`
    ).forEach(input => {
        input.checked = goals.includes(input.value);
    });
}


/* =========================================
   CREATE PROFILE
========================================= */

async function createProfile(event) {
    event.preventDefault();

    const name = document.getElementById("profile-name")
        .value.trim();

    const protein = Number(
        document.getElementById("profile-protein").value
    );

    const calories = Number(
        document.getElementById("profile-calories").value
    );

    const goals = getSelectedGoals("create");

    if (!name || protein <= 0 || calories <= 0 || goals.length === 0) {
        showToast("Complete all fields and select at least one goal.");
        return;
    }

    const profile = {
        id: crypto.randomUUID(),
        name,
        proteinTarget: protein,
        calorieTarget: calories,
        goals,
        xp: 0,
        createdAt: new Date().toISOString()
    };

    try {
        await saveProfile(profile);

        profiles.push(profile);
        activeProfileId = profile.id;

        await saveActiveProfile();

        document.getElementById("profile-form").reset();
        document.getElementById("profile-protein").value = 130;
        document.getElementById("profile-calories").value = 2000;

        refreshApp();
        showToast("Hunter profile created.");

    } catch (error) {
        console.error(error);
        showToast("Could not save profile. Check available storage.");
    }
}


/* =========================================
   SWITCH PROFILE
========================================= */

async function switchProfile(event) {
    activeProfileId = event.target.value || null;

    await saveActiveProfile();

    refreshApp();
}


/* =========================================
   EDIT PROFILE
========================================= */

async function editProfile(event) {
    event.preventDefault();

    const profile = getActiveProfile();

    if (!profile) {
        showToast("Create or select a profile first.");
        return;
    }

    const name = document.getElementById("edit-name")
        .value.trim();

    const protein = Number(
        document.getElementById("edit-protein").value
    );

    const calories = Number(
        document.getElementById("edit-calories").value
    );

    const goals = getSelectedGoals("edit");

    if (!name || protein <= 0 || calories <= 0 || goals.length === 0) {
        showToast("Complete all fields and select at least one goal.");
        return;
    }

    profile.name = name;
    profile.proteinTarget = protein;
    profile.calorieTarget = calories;
    profile.goals = goals;

    try {
        await saveProfile(profile);
        refreshApp();
        showToast("Profile updated.");
    } catch (error) {
        console.error(error);
        showToast("Could not update profile.");
    }
}


/* =========================================
   XP AND RANK SYSTEM
========================================= */

function getHunterStats(xp) {
    const safeXP = Math.max(0, Number(xp) || 0);

    const level = Math.floor(safeXP / 100) + 1;
    const currentLevelXP = safeXP % 100;

    let rank = "E";

    if (level >= 51) rank = "S";
    else if (level >= 36) rank = "A";
    else if (level >= 21) rank = "B";
    else if (level >= 11) rank = "C";
    else if (level >= 6) rank = "D";

    return {
        level,
        rank,
        currentLevelXP,
        nextLevelXP: 100,
        percentage: currentLevelXP
    };
}


/* =========================================
   PROFILE SELECTOR
========================================= */

function updateProfileSelector() {
    const selector = document.getElementById("profile-switch");

    selector.innerHTML = "";

    if (profiles.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No Profile";
        selector.appendChild(option);
        return;
    }

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select Profile";
    selector.appendChild(placeholder);

    profiles.forEach(profile => {
        const option = document.createElement("option");

        option.value = profile.id;
        option.textContent = profile.name;

        selector.appendChild(option);
    });

    selector.value = activeProfileId || "";
}


/* =========================================
   DASHBOARD
========================================= */

function updateDashboard() {
    const profile = getActiveProfile();

    const welcome = document.getElementById("welcome-message");
    const content = document.getElementById("dashboard-content");

    if (!profile) {
        welcome.hidden = false;
        content.hidden = true;
        return;
    }

    welcome.hidden = true;
    content.hidden = false;

    const stats = getHunterStats(profile.xp);

    document.getElementById("hunter-name").textContent = profile.name;

    document.getElementById("hunter-level").textContent =
        `LEVEL ${String(stats.level).padStart(2, "0")}`;

    document.getElementById("hunter-rank").textContent =
        `${stats.rank}-RANK`;

    document.getElementById("hunter-xp").textContent =
        `${stats.currentLevelXP} / 100 XP`;

    document.getElementById("xp-progress").style.width =
        `${stats.percentage}%`;

    document.getElementById("next-rank-message").textContent =
        stats.level === 1
            ? "Your journey starts now."
            : "Keep progressing. Your next level awaits.";

    document.getElementById("protein-target").textContent =
        `${profile.proteinTarget} g`;

    document.getElementById("calorie-target").textContent =
        `${profile.calorieTarget} kcal`;

    const goalDisplay = document.getElementById("goal-display");

    goalDisplay.replaceChildren();

    profile.goals.forEach(goal => {
        const chip = document.createElement("span");

        chip.className = "goal-chip";
        chip.textContent = goal
            .replaceAll("-", " ")
            .replace(/\b\w/g, letter => letter.toUpperCase());

        goalDisplay.appendChild(chip);
    });
}


/* =========================================
   EDIT FORM
========================================= */

function updateEditForm() {
    const profile = getActiveProfile();
    const form = document.getElementById("edit-profile-form");

    form.querySelectorAll("input, button").forEach(element => {
        element.disabled = !profile;
    });

    if (!profile) {
        form.reset();
        return;
    }

    document.getElementById("edit-name").value = profile.name;
    document.getElementById("edit-protein").value = profile.proteinTarget;
    document.getElementById("edit-calories").value = profile.calorieTarget;

    setSelectedGoals("edit", profile.goals || ["general-fitness"]);
}


/* =========================================
   NAVIGATION
========================================= */

function navigate(pageId, button) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    document.querySelectorAll(".bottom-nav button").forEach(item => {
        item.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


/* =========================================
   APP REFRESH
========================================= */

function refreshApp() {
    updateProfileSelector();
    updateDashboard();
    updateEditForm();
}


/* =========================================
   TOAST NOTIFICATION
========================================= */

let toastTimeout;

function showToast(message) {
    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}


/* =========================================
   CONNECTION STATUS
========================================= */

function updateConnectionStatus() {
    const status = document.getElementById("connection-status");

    if (navigator.onLine) {
        status.textContent = "ONLINE";
        status.style.color = "#5be0a0";
    } else {
        status.textContent = "OFFLINE";
        status.style.color = "#ffbd69";
    }
}


/* =========================================
   SERVICE WORKER
========================================= */

async function registerOfflineSupport() {
    if (!("serviceWorker" in navigator)) {
        showToast("Offline app caching is not supported here.");
        return;
    }

    try {
        await navigator.serviceWorker.register("./sw.js");
        console.log("Offline support registered.");
    } catch (error) {
        console.error("Service worker registration failed:", error);
    }
}


/* =========================================
   START APPLICATION
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    document.getElementById("profile-form")
        .addEventListener("submit", createProfile);

    document.getElementById("edit-profile-form")
        .addEventListener("submit", editProfile);

    document.getElementById("profile-switch")
        .addEventListener("change", switchProfile);

    document.querySelectorAll(".bottom-nav button").forEach(button => {
        button.addEventListener("click", () => {
            navigate(button.dataset.page, button);
        });
    });

    document.querySelectorAll("[data-go]").forEach(button => {
        button.addEventListener("click", () => {
            const target = button.dataset.go;
            const navButton = document.querySelector(
                `.bottom-nav button[data-page="${target}"]`
            );

            navigate(target, navButton);
        });
    });

    window.addEventListener("online", updateConnectionStatus);
    window.addEventListener("offline", updateConnectionStatus);

    updateConnectionStatus();

    await initialiseStorage();

    await registerOfflineSupport();
});
