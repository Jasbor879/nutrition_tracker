/* =========================================
   HUNTER FITNESS SYSTEM
   Local-first application
========================================= */

const DB_NAME = "HunterFitnessDB";
const DB_VERSION = 2;

let db = null;
let storageMode = "indexedDB";
let profiles = [];
let activeProfileId = null;
let pendingDeleteProfileId = null;
let toastTimeout = null;
let foodLogs = [];
let customFoods = [];
let selectedNutritionDate = localDateString();
let activeReport = "daily";
let pendingFood = null;

const FOOD_DATABASE = [
  ["Rice, cooked","Indian / staple",130,2.7,28.2,0.3,0.4,"g"],
  ["Chapati, whole wheat","Indian / staple",297,10.5,46,7.5,10.7,"g"],
  ["Dal, cooked (mixed)","Indian / legumes",116,7.8,20.1,0.4,7.9,"g"],
  ["Rajma, cooked","Indian / legumes",127,8.7,22.8,0.5,6.4,"g"],
  ["Chickpeas, boiled","Indian / legumes",164,8.9,27.4,2.6,7.6,"g"],
  ["Soya chunks, dry","Indian / plant protein",345,52,33,0.5,13,"g"],
  ["Paneer","Indian / dairy",265,18.3,1.2,20.8,0,"g"],
  ["Tofu, firm","International / plant protein",144,17.3,2.8,8.7,2.3,"g"],
  ["Greek yogurt, plain","International / dairy",59,10.3,3.6,0.4,0,"g"],
  ["Egg, whole","Indian / animal protein",143,12.6,0.7,9.5,0,"g"],
  ["Egg white","International / animal protein",52,10.9,0.7,0.2,0,"g"],
  ["Chicken breast, cooked","International / animal protein",165,31,0,3.6,0,"g"],
  ["Salmon, cooked","International / animal protein",206,22.1,0,12.4,0,"g"],
  ["Tuna, canned in water","International / animal protein",116,25.5,0,0.8,0,"g"],
  ["Oats, dry","International / grains",389,16.9,66.3,6.9,10.6,"g"],
  ["Durum wheat pasta, dry","International / grains",371,13,74.7,1.5,3.2,"g"],
  ["Whole wheat bread","International / grains",247,13,41,4.2,7,"g"],
  ["Quinoa, cooked","International / grains",120,4.4,21.3,1.9,2.8,"g"],
  ["Potato, boiled","Indian / vegetables",87,1.9,20.1,0.1,1.8,"g"],
  ["Sweet potato, boiled","International / vegetables",76,1.4,17.7,0.1,2.5,"g"],
  ["Broccoli","International / vegetables",34,2.8,6.6,0.4,2.6,"g"],
  ["Spinach","Indian / vegetables",23,2.9,3.6,0.4,2.2,"g"],
  ["Carrot","Indian / vegetables",41,0.9,9.6,0.2,2.8,"g"],
  ["Tomato","Indian / vegetables",18,0.9,3.9,0.2,1.2,"g"],
  ["Cucumber","Indian / vegetables",15,0.7,3.6,0.1,0.5,"g"],
  ["Banana","International / fruit",89,1.1,22.8,0.3,2.6,"g"],
  ["Apple","International / fruit",52,0.3,13.8,0.2,2.4,"g"],
  ["Guava","Indian / fruit",68,2.6,14.3,1,5.4,"g"],
  ["Orange","International / fruit",47,0.9,11.8,0.1,2.4,"g"],
  ["Almonds","International / nuts",579,21.2,21.6,49.9,12.5,"g"],
  ["Peanuts","Indian / nuts",567,25.8,16.1,49.2,8.5,"g"],
  ["Walnuts","International / nuts",654,15.2,13.7,65.2,6.7,"g"],
  ["Chia seeds","International / seeds",486,16.5,42.1,30.7,34.4,"g"],
  ["Pumpkin seeds","International / seeds",559,30.2,10.7,49.1,6,"g"],
  ["Milk, whole","International / dairy",61,3.2,4.8,3.3,0,"ml"],
  ["Milk, skimmed","International / dairy",34,3.4,5,0.1,0,"ml"],
  ["Whey protein powder","International / supplement",400,80,8,6,0,"g"],
  ["Olive oil","International / cooking oil",884,0,0,100,0,"g"],
  ["Ghee","Indian / cooking fat",900,0,0,100,0,"g"],
  ["Peanut butter","International / spread",588,25,20,50,6,"g"],
  ["Idli","Indian / breakfast",146,4.5,30,0.7,1.5,"g"],
  ["Dosa","Indian / breakfast",168,4,29,3.7,1.5,"g"],
  ["Poha","Indian / breakfast",130,2.6,25,2.5,1.5,"g"],
  ["Upma","Indian / breakfast",132,3.5,21,3.5,2,"g"],
  ["Besan chilla","Indian / breakfast",190,10,22,7,4,"g"],
  ["Sprouts, mixed","Indian / legumes",80,5.5,14,0.5,4,"g"],
  ["Sambar","Indian / meal",75,3.5,11,2,3,"g"],
  ["Curd, plain","Indian / dairy",61,3.5,4.7,3.3,0,"g"],
  ["Buttermilk","Indian / dairy",40,3.3,4.8,0.9,0,"ml"],
  ["Mango","Indian / fruit",60,0.8,15,0.4,1.6,"g"],
  ["Papaya","Indian / fruit",43,0.5,10.8,0.3,1.7,"g"],
  ["Watermelon","International / fruit",30,0.6,7.6,0.2,0.4,"g"],
  ["Pasta, cooked","International / grains",158,5.8,30.9,0.9,1.8,"g"],
  ["Brown rice, cooked","International / grains",123,2.7,25.6,1,1.6,"g"],
  ["Lentils, cooked","International / legumes",116,9,20.1,0.4,7.9,"g"],
  ["Black beans, cooked","International / legumes",132,8.9,23.7,0.5,8.7,"g"],
  ["Shrimp, cooked","International / animal protein",99,24,0.2,0.3,0,"g"],
  ["Turkey breast, cooked","International / animal protein",135,29,0,1.6,0,"g"],
  ["Beef, lean cooked","International / animal protein",217,26,0,12,0,"g"],
  ["Cheddar cheese","International / dairy",403,25,1.3,33,0,"g"],
  ["Mozzarella cheese","International / dairy",280,28,3.1,17,0,"g"],
  ["Dark chocolate 70-85%","International / snack",598,7.8,45.9,42.6,10.9,"g"],
  ["Dates","International / fruit",282,2.5,75,0.4,8,"g"],
  ["Raisins","International / fruit",299,3.1,79.2,0.5,3.7,"g"],
  ["Mushroom","International / vegetables",22,3.1,3.3,0.3,1,"g"],
  ["Cauliflower","Indian / vegetables",25,1.9,5,0.3,2,"g"],
  ["Capsicum","Indian / vegetables",31,1,6,0.3,2.1,"g"],
  ["Onion","Indian / vegetables",40,1.1,9.3,0.1,1.7,"g"],
  ["Lettuce","International / vegetables",15,1.4,2.9,0.2,1.3,"g"],
  ["Coconut water","Indian / beverage",19,0.7,3.7,0.2,1.1,"ml"],
  ["Orange juice","International / beverage",45,0.7,10.4,0.2,0.2,"ml"],
  ["Black coffee, unsweetened","International / beverage",2,0.3,0,0,0,"ml"],
  ["Green tea, unsweetened","International / beverage",1,0,0,0,0,"ml"]
].map((item, index) => ({
  id: `food-${index + 1}`,
  name: item[0],
  category: item[1],
  calories: item[2],
  protein: item[3],
  carbs: item[4],
  fats: item[5],
  fibre: item[6],
  baseUnit: item[7],
  basis: item[7] === "ml" ? "100ml" : "100g",
  source: "database"
}));

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725
};

const MEALS = [
  "Breakfast",
  "Lunch",
  "Evening snack",
  "Dinner"
];

const $ = id => document.getElementById(id);

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round(value, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round((safeNumber(value) + Number.EPSILON) * factor) / factor;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function openDialog(id) {
  const dialog = $(id);
  if (!dialog) return;

  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
}

function closeDialog(id) {
  const dialog = $(id);
  if (!dialog) return;

  if (typeof dialog.close === "function" && dialog.open) {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
  }
}

/* =========================================
   DATABASE
========================================= */

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is unavailable."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = event => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains("profiles")) {
        database.createObjectStore("profiles", { keyPath: "id" });
      }

      if (!database.objectStoreNames.contains("settings")) {
        database.createObjectStore("settings", { keyPath: "key" });
      }

      if (!database.objectStoreNames.contains("foodLogs")) {
        const foodStore = database.createObjectStore("foodLogs", {
          keyPath: "id"
        });

        foodStore.createIndex("profileId", "profileId", {
          unique: false
        });

        foodStore.createIndex("date", "date", {
          unique: false
        });
      }

      if (!database.objectStoreNames.contains("customFoods")) {
        const customStore = database.createObjectStore("customFoods", {
          keyPath: "id"
        });

        customStore.createIndex("profileId", "profileId", {
          unique: false
        });
      }
    };

    request.onsuccess = () => {
      db = request.result;

      db.onversionchange = () => {
        db.close();
        showToast("Database updated. Please reload the app.");
      };

      resolve(db);
    };

    request.onerror = () => reject(request.error);

    request.onblocked = () => {
      showToast("Close other open Hunter System tabs and reload.");
    };
  });
}

function dbRequest(storeName, mode, operation) {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database is not available."));
      return;
    }

    let transaction;

    try {
      transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = operation(store);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);

      transaction.onabort = () => reject(
        transaction.error || new Error("Database transaction aborted.")
      );
    } catch (error) {
      reject(error);
    }
  });
}

async function getAllRecords(storeName) {
  return dbRequest(storeName, "readonly", store => store.getAll());
}

async function putRecord(storeName, record) {
  return dbRequest(storeName, "readwrite", store => store.put(record));
}

async function deleteRecord(storeName, id) {
  return dbRequest(storeName, "readwrite", store => store.delete(id));
}

async function clearStore(storeName) {
  return dbRequest(storeName, "readwrite", store => store.clear());
}

async function saveProfile(profile) {
  if (storageMode === "indexedDB") {
    await putRecord("profiles", profile);
  } else {
    const list = JSON.parse(localStorage.getItem("hunterProfiles") || "[]");
    const index = list.findIndex(item => item.id === profile.id);

    if (index >= 0) list[index] = profile;
    else list.push(profile);

    localStorage.setItem("hunterProfiles", JSON.stringify(list));
  }

  const index = profiles.findIndex(item => item.id === profile.id);
  if (index >= 0) profiles[index] = profile;
  else profiles.push(profile);
}

async function saveActiveProfile() {
  if (storageMode === "indexedDB") {
    await putRecord({
      key: "activeProfileId",
      value: activeProfileId
    });
  } else {
    localStorage.setItem("hunterActiveProfileId", activeProfileId || "");
  }
}

async function loadActiveProfile() {
  if (storageMode === "indexedDB") {
    const setting = await dbRequest(
      "settings",
      "readonly",
      store => store.get("activeProfileId")
    );
    return setting?.value || null;
  }

  return localStorage.getItem("hunterActiveProfileId") || null;
}

async function initialiseStorage() {
  try {
    await openDatabase();
    storageMode = "indexedDB";

    profiles = await getAllRecords("profiles");

    const oldProfiles = JSON.parse(
      localStorage.getItem("fitnessProfiles") || "[]"
    );

    if (profiles.length === 0 && oldProfiles.length > 0) {
      for (const profile of oldProfiles) {
        await putRecord("profiles", profile);
      }

      profiles = await getAllRecords("profiles");
      localStorage.removeItem("fitnessProfiles");
    }

    activeProfileId = await loadActiveProfile();

    if (!activeProfileId) {
      activeProfileId = localStorage.getItem("activeProfileId") || null;
    }

    const legacyHunterProfiles = JSON.parse(
      localStorage.getItem("hunterProfiles") || "[]"
    );

    if (profiles.length === 0 && legacyHunterProfiles.length > 0) {
      for (const profile of legacyHunterProfiles) {
        await putRecord("profiles", profile);
      }

      profiles = await getAllRecords("profiles");
    }

    if (!activeProfileId) {
      activeProfileId =
        localStorage.getItem("hunterActiveProfileId") || null;
    }

    if (activeProfileId) {
      await saveActiveProfile();
    }

    try {
      if (navigator.storage?.persist) {
        await navigator.storage.persist();
      }
    } catch (error) {
      console.warn("Persistent storage request was not available.", error);
    }
  } catch (error) {
    console.error("IndexedDB initialisation failed:", error);
    storageMode = "localStorage";

    profiles = JSON.parse(
      localStorage.getItem("hunterProfiles") || "[]"
    );

    activeProfileId =
      localStorage.getItem("hunterActiveProfileId") || null;

    showToast("Using browser fallback storage.");
  }

  await loadNutritionData();
  updateStorageStatus();
}

/* =========================================
   PROFILE DATA AND CALCULATIONS
========================================= */

function getActiveProfile() {
  return profiles.find(profile => profile.id === activeProfileId) || null;
}

function calculateNutritionTargets(profile) {
  if (!profile) return null;

  const weight = safeNumber(profile.weight);
  const bodyFat = safeNumber(profile.bodyFat);
  const activity = ACTIVITY_MULTIPLIERS[profile.activity] || 1.2;

  if (weight <= 0 || bodyFat <= 0 || bodyFat >= 100) {
    return null;
  }

  const leanMass = weight * (1 - bodyFat / 100);
  const bmr = 370 + (21.6 * leanMass);
  const maintenance = bmr * activity;

  const goals = profile.goals || [];
  let calorieAdjustment = 0;

  if (goals.includes("Fat loss")) {
    calorieAdjustment = -0.15;
  } else if (goals.includes("Muscle gain")) {
    calorieAdjustment = 0.08;
  }

  const calories = Math.round(maintenance * (1 + calorieAdjustment));

  let proteinMultiplier = 1.6;

  if (
    goals.includes("Fat loss") ||
    goals.includes("Muscle gain")
  ) {
    proteinMultiplier = 2;
  } else if (
    goals.includes("Strength") ||
    goals.includes("Endurance")
  ) {
    proteinMultiplier = 1.8;
  }

  const protein = Math.round(weight * proteinMultiplier);
  const fats = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(
    0,
    Math.round((calories - protein * 4 - fats * 9) / 4)
  );

  return {
    bmr: Math.round(bmr),
    maintenance: Math.round(maintenance),
    calories,
    protein,
    carbs,
    fats,
    fibre: Math.round((calories / 1000) * 14)
  };
}

function getRank(xp) {
  const value = safeNumber(xp);

  if (value >= 10000) return "S-RANK";
  if (value >= 6000) return "A-RANK";
  if (value >= 3500) return "B-RANK";
  if (value >= 1500) return "C-RANK";
  if (value >= 500) return "D-RANK";

  return "E-RANK";
}

function getLevel(xp) {
  return Math.floor(safeNumber(xp) / 100) + 1;
}

function updateDashboard() {
  const profile = getActiveProfile();

  const emptyPrompt = $("emptyPrompt");
  const dashboardElements = [
    $("profileName"),
    $("profileGoal"),
    $("profileAvatar")
  ];

  if (!profile) {
    if (emptyPrompt) emptyPrompt.hidden = false;

    dashboardElements.forEach(element => {
      if (!element) return;
      if (element.id === "profileName") element.textContent = "No profile selected";
      if (element.id === "profileGoal") element.textContent = "Create a profile to begin";
      if (element.id === "profileAvatar") element.textContent = "?";
    });

    $("calorieTarget").textContent = "—";
    $("proteinTarget").textContent = "—";
    $("carbTarget").textContent = "—";
    $("fatTarget").textContent = "—";
    $("goalList").innerHTML = "";
    $("dashboardWorkoutTarget").textContent =
      "Create a profile to receive your training targets.";

    updateNutritionPage();
    updateWorkoutPage();
    return;
  }

  if (emptyPrompt) emptyPrompt.hidden = true;

  $("profileName").textContent = profile.name;
  $("profileAvatar").textContent =
    (profile.name || "?").trim().charAt(0).toUpperCase();

  $("profileGoal").textContent =
    (profile.goals || []).join(" · ") || "General fitness";

  const xp = safeNumber(profile.xp);
  const level = getLevel(xp);
  const currentLevelXp = xp % 100;

  $("hunterRank").textContent = getRank(xp);
  $("hunterLevel").textContent = String(level).padStart(2, "0");
  $("xpText").textContent = `${currentLevelXp} / 100 XP`;
  $("xpBar").style.width = `${currentLevelXp}%`;

  const attributes = profile.attributes || {};

  $("strengthStat").textContent = String(
    safeNumber(attributes.strength, 1)
  ).padStart(2, "0");

  $("enduranceStat").textContent = String(
    safeNumber(attributes.endurance, 1)
  ).padStart(2, "0");

  $("disciplineStat").textContent = String(
    safeNumber(attributes.discipline, 1)
  ).padStart(2, "0");

  $("mobilityStat").textContent = String(
    safeNumber(attributes.mobility, 1)
  ).padStart(2, "0");

  const targets = calculateNutritionTargets(profile);

  if (targets) {
    $("calorieTarget").textContent = targets.calories.toLocaleString();
    $("proteinTarget").textContent = `${targets.protein} g`;
    $("carbTarget").textContent = `${targets.carbs} g`;
    $("fatTarget").textContent = `${targets.fats} g`;
  }

  $("goalList").innerHTML = (profile.goals || [])
    .map(goal => `<span>${escapeHTML(goal)}</span>`)
    .join("");

  $("dashboardWorkoutTarget").textContent =
    getWorkoutSummary(profile);

  updateNutritionPage();
  updateWorkoutPage();
}

function getWorkoutSummary(profile) {
  const goals = profile.goals || [];

  const items = [];

  if (goals.includes("Strength") || goals.includes("Muscle gain")) {
    items.push("Strength training: 3–4 sessions per week");
  }

  if (goals.includes("Fat loss")) {
    items.push("Cardio and conditioning: 3–4 sessions per week");
  }

  if (goals.includes("Endurance")) {
    items.push("Endurance training: 2–3 sessions per week");
  }

  if (goals.includes("Flexibility")) {
    items.push("Mobility and flexibility: 3–5 sessions per week");
  }

  if (!items.length) {
    items.push("Balanced training: 3–4 sessions per week");
  }

  return items.join(" · ");
}

function updateWorkoutPage() {
  const container = $("workoutRecommendations");
  if (!container) return;

  const profile = getActiveProfile();

  if (!profile) {
    container.textContent =
      "Create a complete profile to receive your workout recommendations.";
    return;
  }

  const goals = profile.goals || [];
  const recommendations = [];

  if (goals.includes("Strength") || goals.includes("Muscle gain")) {
    recommendations.push({
      title: "Strength development",
      description: "3–4 sessions weekly. Prioritise compound movements, progressive overload and adequate recovery."
    });
  }

  if (goals.includes("Fat loss")) {
    recommendations.push({
      title: "Conditioning",
      description: "2–3 cardio or conditioning sessions weekly, alongside resistance training."
    });
  }

  if (goals.includes("Endurance")) {
    recommendations.push({
      title: "Endurance development",
      description: "2–3 aerobic sessions weekly. Increase duration and intensity gradually."
    });
  }

  if (goals.includes("Flexibility")) {
    recommendations.push({
      title: "Mobility",
      description: "10–15 minutes of mobility work on most training days."
    });
  }

  if (!recommendations.length) {
    recommendations.push({
      title: "General fitness",
      description: "Combine resistance training, cardiovascular exercise and mobility work across the week."
    });
  }

  container.innerHTML = recommendations.map(item => `
    <div class="workout-item">
      <strong>${escapeHTML(item.title)}</strong>
      <p>${escapeHTML(item.description)}</p>
    </div>
  `).join("");
}

/* =========================================
   PROFILE MANAGEMENT
========================================= */

function openCreateProfile() {
  $("profileForm").reset();
  $("editingProfileId").value = "";
  $("profileDialogTitle").textContent = "Create profile";
  openDialog("profileDialog");
}

function openEditProfile(profileId) {
  const profile = profiles.find(item => item.id === profileId);
  if (!profile) return;

  $("profileForm").reset();
  $("editingProfileId").value = profile.id;
  $("profileDialogTitle").textContent = "Edit profile";

  $("profileNameInput").value = profile.name || "";
  $("profileHeight").value = profile.height || "";
  $("profileWeight").value = profile.weight || "";
  $("profileBodyFat").value = profile.bodyFat || "";
  $("profileActivity").value = profile.activity || "moderate";

  document.querySelectorAll('input[name="profileGoals"]').forEach(input => {
    input.checked = (profile.goals || []).includes(input.value);
  });

  closeDialog("profilesDialog");
  openDialog("profileDialog");
}

async function handleProfileSubmit(event) {
  event.preventDefault();

  const name = $("profileNameInput").value.trim();
  const height = safeNumber($("profileHeight").value);
  const weight = safeNumber($("profileWeight").value);
  const bodyFat = safeNumber($("profileBodyFat").value);
  const activity = $("profileActivity").value;

  const goals = Array.from(
    document.querySelectorAll('input[name="profileGoals"]:checked')
  ).map(input => input.value);

  if (!name || !height || !weight || !bodyFat || !activity) {
    showToast("Please complete all required profile fields.");
    return;
  }

  const editingId = $("editingProfileId").value;
  const existing = profiles.find(item => item.id === editingId);

  const profile = {
    ...(existing || {}),
    id: editingId || createId(),
    name,
    height,
    weight,
    bodyFat,
    activity,
    goals,
    xp: safeNumber(existing?.xp),
    attributes: existing?.attributes || {
      strength: 1,
      endurance: 1,
      discipline: 1,
      mobility: 1
    },
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    await saveProfile(profile);

    if (!activeProfileId || editingId === activeProfileId) {
      activeProfileId = profile.id;
      await saveActiveProfile();
    }

    closeDialog("profileDialog");
    renderProfileList();
    updateDashboard();
    showToast(existing ? "Profile updated." : "Profile created.");
  } catch (error) {
    console.error(error);
    showToast("Unable to save profile.");
  }
}

function renderProfileList() {
  const container = $("profileList");
  if (!container) return;

  if (!profiles.length) {
    container.innerHTML = `<p class="muted">No profiles created yet.</p>`;
    return;
  }

  container.innerHTML = profiles.map(profile => {
    const active = profile.id === activeProfileId;

    return `
      <div class="profile-list-item">
        <strong>${escapeHTML(profile.name)}</strong>
        <p class="muted">
          ${escapeHTML((profile.goals || []).join(" · ") || "General fitness")}
          ${active ? " · ACTIVE" : ""}
        </p>
        <button type="button" class="secondary-btn"
          data-action="select-profile" data-id="${escapeHTML(profile.id)}">
          ${active ? "Selected" : "Select"}
        </button>
        <button type="button" class="secondary-btn"
          data-action="edit-profile" data-id="${escapeHTML(profile.id)}">
          Edit
        </button>
        <button type="button" class="danger-btn"
          data-action="delete-profile" data-id="${escapeHTML(profile.id)}">
          Delete
        </button>
      </div>
    `;
  }).join("");
}

async function selectProfile(profileId) {
  if (!profiles.some(profile => profile.id === profileId)) return;

  activeProfileId = profileId;
  await saveActiveProfile();
  await loadNutritionData();

  renderProfileList();
  updateDashboard();
  showToast("Active profile changed.");
}

function requestDeleteProfile(profileId) {
  const profile = profiles.find(item => item.id === profileId);
  if (!profile) return;

  pendingDeleteProfileId = profileId;
  $("confirmMessage").textContent =
    `Delete ${profile.name} and its locally stored nutrition records?`;

  closeDialog("profilesDialog");
  openDialog("confirmDialog");
}

async function confirmDeleteProfile() {
  if (!pendingDeleteProfileId) return;

  const id = pendingDeleteProfileId;

  try {
    if (storageMode === "indexedDB") {
      const transaction = db.transaction(
        ["profiles", "foodLogs", "customFoods", "settings"],
        "readwrite"
      );

      transaction.objectStore("profiles").delete(id);

      const logs = await new Promise((resolve, reject) => {
        const request = transaction.objectStore("foodLogs").getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      logs.filter(log => log.profileId === id).forEach(log => {
        transaction.objectStore("foodLogs").delete(log.id);
      });

      const foods = await new Promise((resolve, reject) => {
        const request = transaction.objectStore("customFoods").getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      foods.filter(food => food.profileId === id).forEach(food => {
        transaction.objectStore("customFoods").delete(food.id);
      });

      if (activeProfileId === id) {
        transaction.objectStore("settings").put({
          key: "activeProfileId",
          value: null
        });
      }

      await new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } else {
      localStorage.setItem(
        "hunterProfiles",
        JSON.stringify(profiles.filter(profile => profile.id !== id))
      );
      foodLogs = foodLogs.filter(log => log.profileId !== id);
      customFoods = customFoods.filter(food => food.profileId !== id);
      localStorage.setItem("hunterFoodLogs", JSON.stringify(foodLogs));
      localStorage.setItem("hunterCustomFoods", JSON.stringify(customFoods));
    }

    profiles = profiles.filter(profile => profile.id !== id);

    if (activeProfileId === id) {
      activeProfileId = profiles[0]?.id || null;
      await saveActiveProfile();
    }

    pendingDeleteProfileId = null;
    closeDialog("confirmDialog");

    await loadNutritionData();
    renderProfileList();
    updateDashboard();

    showToast("Profile deleted.");
  } catch (error) {
    console.error(error);
    showToast("Could not delete profile.");
  }
}

/* =========================================
   NUTRITION DATA STORAGE
========================================= */

async function loadNutritionData() {
  if (storageMode === "indexedDB") {
    try {
      foodLogs = await getAllRecords("foodLogs");
      customFoods = await getAllRecords("customFoods");
    } catch (error) {
      console.error("Nutrition data loading failed:", error);
      foodLogs = [];
      customFoods = [];
    }
  } else {
    foodLogs = JSON.parse(localStorage.getItem("hunterFoodLogs") || "[]");
    customFoods = JSON.parse(localStorage.getItem("hunterCustomFoods") || "[]");
  }
}

async function saveFoodLog(log) {
  if (storageMode === "indexedDB") {
    await putRecord("foodLogs", log);
  } else {
    const index = foodLogs.findIndex(item => item.id === log.id);
    if (index >= 0) foodLogs[index] = log;
    else foodLogs.push(log);

    localStorage.setItem("hunterFoodLogs", JSON.stringify(foodLogs));
  }

  const index = foodLogs.findIndex(item => item.id === log.id);
  if (index >= 0) foodLogs[index] = log;
  else foodLogs.push(log);
}

async function removeFoodLog(id) {
  if (storageMode === "indexedDB") {
    await deleteRecord("foodLogs", id);
  }

  foodLogs = foodLogs.filter(log => log.id !== id);

  if (storageMode !== "indexedDB") {
    localStorage.setItem("hunterFoodLogs", JSON.stringify(foodLogs));
  }
}

async function saveCustomFood(food) {
  if (storageMode === "indexedDB") {
    await putRecord("customFoods", food);
  } else {
    const index = customFoods.findIndex(item => item.id === food.id);
    if (index >= 0) customFoods[index] = food;
    else customFoods.push(food);

    localStorage.setItem("hunterCustomFoods", JSON.stringify(customFoods));
  }

  const index = customFoods.findIndex(item => item.id === food.id);
  if (index >= 0) customFoods[index] = food;
  else customFoods.push(food);
}

/* =========================================
   FOOD SEARCH AND ENTRY
========================================= */

function getAvailableFoods() {
  const profile = getActiveProfile();

  const profileFoods = customFoods.filter(food =>
    food.profileId === profile?.id
  );

  return [...FOOD_DATABASE, ...profileFoods];
}

function searchFoods(query) {
  const term = query.trim().toLowerCase();
  if (!term) return [];

  return getAvailableFoods()
    .filter(food => {
      return (
        food.name.toLowerCase().includes(term) ||
        (food.category || "").toLowerCase().includes(term)
      );
    })
    .slice(0, 25);
}

function renderFoodSearchResults() {
  const query = $("foodSearch").value;
  const container = $("foodSearchResults");

  if (!query.trim()) {
    container.innerHTML =
      `<p class="muted">Search the food database to add an item.</p>`;
    return;
  }

  const results = searchFoods(query);

  if (!results.length) {
    container.innerHTML =
      `<p class="muted">No matching foods found. Try another search or create a custom food.</p>`;
    return;
  }

  container.innerHTML = results.map(food => `
    <button type="button" class="food-result"
      data-action="add-food" data-id="${escapeHTML(food.id)}">
      <span>
        <strong>${escapeHTML(food.name)}</strong>
        <small>${escapeHTML(food.category || "Custom food")} · Per ${food.basis === "100ml" ? "100 ml" : food.basis === "serving" ? "serving" : "100 g"}</small>
      </span>
      <span class="food-result-calories">${round(food.calories)} kcal</span>
    </button>
  `).join("");
}

function findFoodById(id) {
  return getAvailableFoods().find(food => food.id === id);
}

function openFoodEntry(food) {
  if (!getActiveProfile()) {
    showToast("Create or select a profile first.");
    return;
  }

  pendingFood = food;

  $("foodEntryTitle").textContent = "Add food";
  $("foodEntryId").value = "";
  $("foodEntrySourceId").value = food.id;
  $("foodEntryFoodName").textContent = food.name;
  $("foodEntryQuantity").value = 100;

  const unitSelect = $("foodEntryUnit");
  unitSelect.innerHTML = "";

  if (food.basis === "100ml") {
    unitSelect.innerHTML = `<option value="ml">millilitres (ml)</option>`;
  } else if (food.basis === "serving") {
    unitSelect.innerHTML = `<option value="serving">serving</option>`;
  } else {
    unitSelect.innerHTML = `
      <option value="g">grams (g)</option>
      <option value="piece">piece</option>
    `;
  }

  $("foodEntryQuantity").value = food.basis === "serving" ? 1 : 100;

  $("foodEntryBaseNote").textContent =
    food.basis === "100ml"
      ? "Nutrition values are based on 100 ml."
      : food.basis === "serving"
        ? "Nutrition values are based on one serving."
        : "Nutrition values are based on 100 g. For piece-based foods, enter an approximate gram weight unless a piece weight is known.";

  openDialog("foodEntryDialog");
}

function scaleFoodMacros(food, quantity, unit) {
  let factor;

  if (food.basis === "serving") {
    factor = quantity;
  } else if (food.basis === "100ml") {
    factor = quantity / 100;
  } else {
    factor = quantity / 100;
  }

  return {
    calories: round(food.calories * factor),
    protein: round(food.protein * factor),
    carbs: round(food.carbs * factor),
    fats: round(food.fats * factor),
    fibre: round(food.fibre * factor)
  };
}

async function handleFoodEntry(event) {
  event.preventDefault();

  const profile = getActiveProfile();
  if (!profile || !pendingFood) {
    showToast("Select a profile and food first.");
    return;
  }

  const quantity = safeNumber($("foodEntryQuantity").value);
  const unit = $("foodEntryUnit").value;

  if (quantity <= 0) {
    showToast("Enter a valid quantity.");
    return;
  }

  const macros = scaleFoodMacros(pendingFood, quantity, unit);

  const log = {
    id: createId(),
    profileId: profile.id,
    date: selectedNutritionDate,
    meal: $("foodEntryMeal").value,
    name: pendingFood.name,
    sourceFoodId: pendingFood.id,
    source: pendingFood.source || "custom",
    quantity,
    unit,
    ...macros,
    createdAt: new Date().toISOString()
  };

  try {
    await saveFoodLog(log);
    closeDialog("foodEntryDialog");
    $("foodSearch").value = "";
    renderFoodSearchResults();
    updateNutritionPage();
    showToast("Food added to your meal log.");
  } catch (error) {
    console.error(error);
    showToast("Could not save food entry.");
  }
}

async function deleteFoodEntry(id) {
  try {
    await removeFoodLog(id);
    updateNutritionPage();
    showToast("Food entry removed.");
  } catch (error) {
    console.error(error);
    showToast("Could not remove food entry.");
  }
}

/* =========================================
   CUSTOM FOOD CREATION
========================================= */

function openCustomFoodForm() {
  if (!getActiveProfile()) {
    showToast("Create or select a profile first.");
    return;
  }

  $("customFoodForm").reset();
  openDialog("customFoodDialog");
}

async function handleCustomFoodSubmit(event) {
  event.preventDefault();

  const profile = getActiveProfile();
  if (!profile) {
    showToast("Select a profile first.");
    return;
  }

  const name = $("customFoodName").value.trim();
  const basis = $("customFoodBasis").value;

  const food = {
    id: createId(),
    profileId: profile.id,
    name,
    category: "Custom food",
    basis,
    baseUnit: basis === "100ml" ? "ml" : "g",
    calories: safeNumber($("customCalories").value),
    protein: safeNumber($("customProtein").value),
    carbs: safeNumber($("customCarbs").value),
    fats: safeNumber($("customFats").value),
    fibre: safeNumber($("customFibre").value),
    source: "custom",
    createdAt: new Date().toISOString()
  };

  if (!name) {
    showToast("Enter a food name.");
    return;
  }

  try {
    await saveCustomFood(food);
    closeDialog("customFoodDialog");
    $("foodSearch").value = name;
    renderFoodSearchResults();
    showToast("Custom food saved.");
  } catch (error) {
    console.error(error);
    showToast("Could not save custom food.");
  }
}

/* =========================================
   QUICK MACRO ENTRY
========================================= */

function openQuickMacroForm() {
  if (!getActiveProfile()) {
    showToast("Create or select a profile first.");
    return;
  }

  $("quickMacroForm").reset();
  openDialog("quickMacroDialog");
}

async function handleQuickMacroSubmit(event) {
  event.preventDefault();

  const profile = getActiveProfile();
  if (!profile) {
    showToast("Select a profile first.");
    return;
  }

  const name = $("quickMacroName").value.trim();

  if (!name) {
    showToast("Enter an entry name.");
    return;
  }

  const log = {
    id: createId(),
    profileId: profile.id,
    date: selectedNutritionDate,
    meal: $("quickMacroMeal").value,
    name,
    source: "quick",
    quantity: 1,
    unit: "entry",
    calories: safeNumber($("quickCalories").value),
    protein: safeNumber($("quickProtein").value),
    carbs: safeNumber($("quickCarbs").value),
    fats: safeNumber($("quickFats").value),
    fibre: safeNumber($("quickFibre").value),
    createdAt: new Date().toISOString()
  };

  try {
    await saveFoodLog(log);
    closeDialog("quickMacroDialog");
    updateNutritionPage();
    showToast("Macros added to your meal log.");
  } catch (error) {
    console.error(error);
    showToast("Could not save macro entry.");
  }
}

/* =========================================
   NUTRITION SUMMARY
========================================= */

function getProfileLogs(profileId, date) {
  return foodLogs.filter(log =>
    log.profileId === profileId && log.date === date
  );
}

function sumMacros(logs) {
  return logs.reduce((total, log) => {
    total.calories += safeNumber(log.calories);
    total.protein += safeNumber(log.protein);
    total.carbs += safeNumber(log.carbs);
    total.fats += safeNumber(log.fats);
    total.fibre += safeNumber(log.fibre);
    return total;
  }, {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    fibre: 0
  });
}

function updateProgressBar(barId, consumed, target) {
  const element = $(barId);
  if (!element) return;

  const percentage = target > 0
    ? Math.min(100, Math.max(0, (consumed / target) * 100))
    : 0;

  element.style.width = `${percentage}%`;
}

function updateNutritionPage() {
  const profile = getActiveProfile();
  const targets = calculateNutritionTargets(profile);

  if ($("nutritionDate")) {
    $("nutritionDate").value = selectedNutritionDate;
  }

  if (!profile || !targets) {
    [
      "consumedCalories",
      "consumedProtein",
      "consumedCarbs",
      "consumedFats",
      "consumedFibre"
    ].forEach(id => {
      if ($(id)) $(id).textContent = id === "consumedCalories" ? "0" : "0 g";
    });

    $("nutritionCalories").textContent = "—";
    $("nutritionProtein").textContent = "—";
    $("nutritionCarbs").textContent = "—";
    $("nutritionFats").textContent = "—";
    $("nutritionExplanation").textContent =
      "Create a profile to calculate your nutrition targets.";

    $("mealLogList").innerHTML =
      `<p class="muted">Select a profile to start tracking meals.</p>`;

    $("nutritionReport").innerHTML =
      `<p class="muted">Select a profile to view reports.</p>`;

    return;
  }

  const logs = getProfileLogs(profile.id, selectedNutritionDate);
  const totals = sumMacros(logs);

  $("nutritionDateTitle").textContent =
    selectedNutritionDate === localDateString()
      ? "TODAY'S INTAKE"
      : "DAILY INTAKE";

  $("nutritionDateLabel").textContent =
    new Date(`${selectedNutritionDate}T12:00:00`).toLocaleDateString(
      undefined,
      { weekday: "long", day: "numeric", month: "short", year: "numeric" }
    );

  $("consumedCalories").textContent = Math.round(totals.calories).toLocaleString();
  $("consumedProtein").textContent = `${round(totals.protein)} g`;
  $("consumedCarbs").textContent = `${round(totals.carbs)} g`;
  $("consumedFats").textContent = `${round(totals.fats)} g`;
  $("consumedFibre").textContent = `${round(totals.fibre)} g`;

  $("calorieProgressText").textContent =
    `${Math.round(totals.calories)} / ${targets.calories} kcal`;

  $("proteinProgressText").textContent =
    `${round(totals.protein)} / ${targets.protein} g`;

  $("carbsProgressText").textContent =
    `${round(totals.carbs)} / ${targets.carbs} g`;

  $("fatsProgressText").textContent =
    `${round(totals.fats)} / ${targets.fats} g`;

  updateProgressBar("calorieProgressBar", totals.calories, targets.calories);
  updateProgressBar("proteinProgressBar", totals.protein, targets.protein);
  updateProgressBar("carbsProgressBar", totals.carbs, targets.carbs);
  updateProgressBar("fatsProgressBar", totals.fats, targets.fats);

  $("nutritionCalories").textContent = targets.calories.toLocaleString();
  $("nutritionProtein").textContent = `${targets.protein} g`;
  $("nutritionCarbs").textContent = `${targets.carbs} g`;
  $("nutritionFats").textContent = `${targets.fats} g`;

  $("nutritionExplanation").textContent =
    `Estimated BMR: ${targets.bmr} kcal. Estimated maintenance: ${targets.maintenance} kcal. Your targets are calculated using body composition, activity level and selected fitness goals.`;

  renderMealLog(logs);
  renderNutritionReport();
}

function renderMealLog(logs) {
  const container = $("mealLogList");

  if (!logs.length) {
    container.innerHTML =
      `<p class="muted">No food logged for this day yet.</p>`;
    return;
  }

  container.innerHTML = MEALS.map(meal => {
    const mealLogs = logs.filter(log => log.meal === meal);

    if (!mealLogs.length) return "";

    const mealCalories = mealLogs.reduce(
      (total, log) => total + safeNumber(log.calories),
      0
    );

    return `
      <div class="meal-group">
        <h4>${escapeHTML(meal)} · ${Math.round(mealCalories)} kcal</h4>
        ${mealLogs.map(log => `
          <div class="meal-entry">
            <div>
              <strong>${escapeHTML(log.name)}</strong>
              <small>
                ${escapeHTML(String(log.quantity ?? ""))}
                ${escapeHTML(log.unit || "")}
                · ${Math.round(safeNumber(log.calories))} kcal
                · P ${round(log.protein)} g
                · C ${round(log.carbs)} g
                · F ${round(log.fats)} g
              </small>
            </div>
            <div class="meal-entry-actions">
              <button type="button" data-action="delete-food"
                data-id="${escapeHTML(log.id)}">Remove</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }).join("");
}

/* =========================================
   DAILY / WEEKLY / MONTHLY REPORTS
========================================= */

function getDateRange(reportType, selectedDate) {
  const date = new Date(`${selectedDate}T12:00:00`);

  if (reportType === "daily") {
    return {
      start: selectedDate,
      end: selectedDate,
      days: 1
    };
  }

  if (reportType === "weekly") {
    const day = date.getDay();
    const difference = day === 0 ? 6 : day - 1;

    const start = new Date(date);
    start.setDate(date.getDate() - difference);

    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    return {
      start: localDateString(start),
      end: localDateString(end),
      days: 7
    };
  }

  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  return {
    start: localDateString(start),
    end: localDateString(end),
    days: end.getDate()
  };
}

function renderNutritionReport() {
  const container = $("nutritionReport");
  const profile = getActiveProfile();

  if (!profile) return;

  const range = getDateRange(activeReport, selectedNutritionDate);

  const logs = foodLogs.filter(log =>
    log.profileId === profile.id &&
    log.date >= range.start &&
    log.date <= range.end
  );

  const totals = sumMacros(logs);
  const daysWithLogs = new Set(logs.map(log => log.date)).size;
  const divisor = activeReport === "daily"
    ? 1
    : Math.max(1, daysWithLogs);

  const average = {
    calories: totals.calories / divisor,
    protein: totals.protein / divisor,
    carbs: totals.carbs / divisor,
    fats: totals.fats / divisor
  };

  const title = activeReport === "daily"
    ? "Selected day"
    : activeReport === "weekly"
      ? "Selected week"
      : "Selected month";

  container.innerHTML = `
    <p class="eyebrow">${title.toUpperCase()}</p>
    <div class="report-summary">
      <div><span>Total calories</span><strong>${Math.round(totals.calories).toLocaleString()}</strong></div>
      <div><span>Total protein</span><strong>${round(totals.protein)} g</strong></div>
      <div><span>Average calories / logged day</span><strong>${Math.round(average.calories).toLocaleString()}</strong></div>
      <div><span>Average protein / logged day</span><strong>${round(average.protein)} g</strong></div>
      <div><span>Days with entries</span><strong>${daysWithLogs}</strong></div>
      <div><span>Total food entries</span><strong>${logs.length}</strong></div>
    </div>
    <p class="small-note">
      ${escapeHTML(range.start)} to ${escapeHTML(range.end)}.
      Averages use days with at least one food entry, not all calendar days.
    </p>
  `;
}

/* =========================================
   BACKUP AND RESTORE
========================================= */

function downloadJSON(data, filename) {
  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportBackup() {
  try {
    const backup = {
      app: "Hunter Fitness System",
      version: 2,
      exportedAt: new Date().toISOString(),
      activeProfileId,
      profiles,
      foodLogs,
      customFoods
    };

    downloadJSON(
      backup,
      `hunter-fitness-backup-${localDateString()}.json`
    );

    $("backupStatus").textContent = "Backup exported successfully.";
    showToast("Backup exported.");
  } catch (error) {
    console.error(error);
    showToast("Could not export backup.");
  }
}

function validateBackup(data) {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid backup file.");
  }

  if (!Array.isArray(data.profiles)) {
    throw new Error("Backup does not contain a valid profiles list.");
  }

  if (data.foodLogs !== undefined && !Array.isArray(data.foodLogs)) {
    throw new Error("Invalid food logs in backup.");
  }

  if (data.customFoods !== undefined && !Array.isArray(data.customFoods)) {
    throw new Error("Invalid custom foods in backup.");
  }

  return data;
}

async function importBackup(file) {
  if (!file) return;

  try {
    const text = await file.text();
    const data = validateBackup(JSON.parse(text));

    const existingProfileIds = new Set(profiles.map(profile => profile.id));

    for (const profile of data.profiles) {
      if (!profile.id || !profile.name) continue;

      if (existingProfileIds.has(profile.id)) {
        const existing = profiles.find(item => item.id === profile.id);

        const merged = {
          ...existing,
          ...profile
        };

        await saveProfile(merged);
      } else {
        await saveProfile(profile);
        existingProfileIds.add(profile.id);
      }
    }

    if (data.foodLogs) {
      for (const log of data.foodLogs) {
        if (!log.id || !log.profileId) continue;

        const exists = foodLogs.some(item => item.id === log.id);

        if (!exists) {
          await saveFoodLog(log);
        }
      }
    }

    if (data.customFoods) {
      for (const food of data.customFoods) {
        if (!food.id || !food.profileId) continue;

        const exists = customFoods.some(item => item.id === food.id);

        if (!exists) {
          await saveCustomFood(food);
        }
      }
    }

    if (
      data.activeProfileId &&
      profiles.some(profile => profile.id === data.activeProfileId)
    ) {
      activeProfileId = data.activeProfileId;
      await saveActiveProfile();
    } else if (!activeProfileId && profiles.length) {
      activeProfileId = profiles[0].id;
      await saveActiveProfile();
    }

    await loadNutritionData();

    renderProfileList();
    updateDashboard();

    $("backupStatus").textContent = "Backup imported successfully.";
    showToast("Backup imported.");
  } catch (error) {
    console.error(error);
    $("backupStatus").textContent = `Import failed: ${error.message}`;
    showToast("Backup import failed.");
  } finally {
    $("importBackupInput").value = "";
  }
}

/* =========================================
   STORAGE STATUS AND CLEAR DATA
========================================= */

function updateStorageStatus() {
  const status = $("storageStatus");
  const description = $("storageDescription");

  if (storageMode === "indexedDB") {
    if (status) status.textContent = "LOCAL DATABASE";
    if (description) {
      description.textContent =
        "IndexedDB is active. Your profiles and nutrition records are stored locally in this browser.";
    }
  } else {
    if (status) status.textContent = "BROWSER STORAGE";
    if (description) {
      description.textContent =
        "Browser fallback storage is active. Export backups regularly.";
    }
  }
}

function requestClearAllData() {
  $("confirmMessage").textContent =
    "This will delete all Hunter System profiles, settings, food logs and custom foods from this browser. Export a backup first if you want to keep your data.";

  pendingDeleteProfileId = null;

  $("confirmDeleteBtn").textContent = "DELETE ALL DATA";
  openDialog("confirmDialog");
}

async function clearAllData() {
  try {
    if (storageMode === "indexedDB") {
      const transaction = db.transaction(
        ["profiles", "settings", "foodLogs", "customFoods"],
        "readwrite"
      );

      transaction.objectStore("profiles").clear();
      transaction.objectStore("settings").clear();
      transaction.objectStore("foodLogs").clear();
      transaction.objectStore("customFoods").clear();

      await new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    }

    localStorage.removeItem("hunterProfiles");
    localStorage.removeItem("hunterActiveProfileId");
    localStorage.removeItem("hunterFoodLogs");
    localStorage.removeItem("hunterCustomFoods");
    localStorage.removeItem("fitnessProfiles");
    localStorage.removeItem("activeProfileId");

    profiles = [];
    foodLogs = [];
    customFoods = [];
    activeProfileId = null;

    closeDialog("confirmDialog");
    updateDashboard();
    renderProfileList();

    showToast("All local app data deleted.");
  } catch (error) {
    console.error(error);
    showToast("Could not clear app data.");
  }
}

/* =========================================
   NAVIGATION
========================================= */

function navigateTo(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  if (pageId === "nutritionPage") {
    updateNutritionPage();
  }

  if (pageId === "workoutsPage") {
    updateWorkoutPage();
  }
}

/* =========================================
   EVENT HANDLERS
========================================= */

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.page);
    });
  });

  $("manageProfilesBtn").addEventListener("click", () => {
    renderProfileList();
    openDialog("profilesDialog");
  });

  $("settingsProfilesBtn").addEventListener("click", () => {
    renderProfileList();
    openDialog("profilesDialog");
  });

  $("createFirstProfile").addEventListener("click", openCreateProfile);
  $("addProfileBtn").addEventListener("click", openCreateProfile);

  $("profileForm").addEventListener("submit", handleProfileSubmit);

  $("cancelProfileBtn").addEventListener("click", () => {
    closeDialog("profileDialog");
  });

  $("closeProfileDialog").addEventListener("click", () => {
    closeDialog("profileDialog");
  });

  $("closeProfilesDialog").addEventListener("click", () => {
    closeDialog("profilesDialog");
  });

  $("profileList").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "select-profile") {
      selectProfile(id);
    } else if (action === "edit-profile") {
      openEditProfile(id);
    } else if (action === "delete-profile") {
      requestDeleteProfile(id);
    }
  });

  $("cancelDeleteBtn").addEventListener("click", () => {
    pendingDeleteProfileId = null;
    closeDialog("confirmDialog");
    $("confirmDeleteBtn").textContent = "DELETE PROFILE";
  });

  $("keepProfileBtn").addEventListener("click", () => {
    pendingDeleteProfileId = null;
    closeDialog("confirmDialog");
    $("confirmDeleteBtn").textContent = "DELETE PROFILE";
  });

  $("confirmDeleteBtn").addEventListener("click", async () => {
    if (pendingDeleteProfileId) {
      $("confirmDeleteBtn").textContent = "DELETE PROFILE";
      await confirmDeleteProfile();
    } else {
      await clearAllData();
    }
  });

  $("exportBackupBtn").addEventListener("click", exportBackup);

  $("importBackupInput").addEventListener("change", event => {
    importBackup(event.target.files?.[0]);
  });

  $("clearAllDataBtn").addEventListener("click", requestClearAllData);

  $("foodSearch").addEventListener("input", renderFoodSearchResults);

  $("foodSearchResults").addEventListener("click", event => {
    const button = event.target.closest('[data-action="add-food"]');
    if (!button) return;

    const food = findFoodById(button.dataset.id);
    if (food) openFoodEntry(food);
  });

  $("foodEntryForm").addEventListener("submit", handleFoodEntry);

  $("closeFoodEntryBtn").addEventListener("click", () => {
    closeDialog("foodEntryDialog");
  });

  $("cancelFoodEntryBtn").addEventListener("click", () => {
    closeDialog("foodEntryDialog");
  });

  $("openCustomFoodBtn").addEventListener("click", openCustomFoodForm);

  $("customFoodForm").addEventListener("submit", handleCustomFoodSubmit);

  $("closeCustomFoodBtn").addEventListener("click", () => {
    closeDialog("customFoodDialog");
  });

  $("cancelCustomFoodBtn").addEventListener("click", () => {
    closeDialog("customFoodDialog");
  });

  $("openQuickMacroBtn").addEventListener("click", openQuickMacroForm);

  $("quickMacroForm").addEventListener("submit", handleQuickMacroSubmit);

  $("closeQuickMacroBtn").addEventListener("click", () => {
    closeDialog("quickMacroDialog");
  });

  $("cancelQuickMacroBtn").addEventListener("click", () => {
    closeDialog("quickMacroDialog");
  });

  $("mealLogList").addEventListener("click", event => {
    const button = event.target.closest('[data-action="delete-food"]');
    if (!button) return;

    deleteFoodEntry(button.dataset.id);
  });

  $("nutritionDate").addEventListener("change", event => {
    if (!event.target.value) return;

    selectedNutritionDate = event.target.value;
    updateNutritionPage();
  });

  document.querySelectorAll(".report-tab").forEach(button => {
    button.addEventListener("click", () => {
      activeReport = button.dataset.report;

      document.querySelectorAll(".report-tab").forEach(tab => {
        tab.classList.toggle("active", tab === button);
      });

      renderNutritionReport();
    });
  });

  $("foodEntryDialog").addEventListener("click", event => {
    if (event.target === $("foodEntryDialog")) {
      closeDialog("foodEntryDialog");
    }
  });
}

/* =========================================
   SERVICE WORKER
========================================= */

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("Hunter System service worker registered."))
      .catch(error => {
        console.error("Service worker registration failed:", error);
      });
  });
}

/* =========================================
   APPLICATION STARTUP
========================================= */

async function initialiseApp() {
  bindEvents();

  if ($("nutritionDate")) {
    $("nutritionDate").value = selectedNutritionDate;
  }

  await initialiseStorage();

  renderProfileList();
  updateDashboard();
  renderFoodSearchResults();

  registerServiceWorker();
}

document.addEventListener("DOMContentLoaded", () => {
  initialiseApp().catch(error => {
    console.error("Hunter System failed to initialise:", error);
    showToast("App initialisation failed. Reload the page.");
  });
});