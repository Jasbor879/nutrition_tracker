"use strict";

const STORAGE_KEY = "hunterFitnessProfiles_v2";
const ACTIVE_KEY = "hunterFitnessActiveProfile_v2";

const $ = (id) => document.getElementById(id);

let profiles = readProfiles();
let activeProfileId = localStorage.getItem(ACTIVE_KEY);

function readProfiles() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Profile loading failed:", error);
    return [];
  }
}

function persistProfiles() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    return true;
  } catch (error) {
    console.error("Profile saving failed:", error);
    alert("Unable to save. Check your browser storage settings.");
    return false;
  }
}

function makeId() {
  return "hunter_" + Date.now() + "_" +
    Math.random().toString(36).slice(2, 9);
}

function activeProfile() {
  return profiles.find(p => p.id === activeProfileId) || null;
}

function setActive(id) {
  activeProfileId = id || null;

  try {
    if (activeProfileId) {
      localStorage.setItem(ACTIVE_KEY, activeProfileId);
    } else {
      localStorage.removeItem(ACTIVE_KEY);
    }
  } catch (error) {
    console.warn("Could not save active profile:", error);
  }

  renderApp();
}

function rankFor(level) {
  if (level >= 51) return "S-RANK";
  if (level >= 36) return "A-RANK";
  if (level >= 21) return "B-RANK";
  if (level >= 11) return "C-RANK";
  if (level >= 6) return "D-RANK";
  return "E-RANK";
}

function goalName(goal) {
  return {
    fatloss: "Fat Loss",
    recomp: "Body Recomposition",
    maintain: "Weight Maintenance",
    muscle: "Muscle Gain"
  }[goal] || "Fitness";
}

function calculate(profile) {
  const adjustment = profile.sex === "male" ? 5 : -161;

  const bmr =
    10 * profile.weight +
    6.25 * profile.height -
    5 * profile.age +
    adjustment;

  const tdee = bmr * profile.activity;

  let calories = tdee;

  if (profile.goal === "fatloss") calories *= 0.85;
  if (profile.goal === "recomp") calories *= 0.95;
  if (profile.goal === "muscle") calories *= 1.08;

  let protein;

  if (profile.bodyFat !== null && profile.bodyFat !== undefined) {
    const leanMass = profile.weight * (1 - profile.bodyFat / 100);
    protein = leanMass * 2;
  } else {
    protein = profile.weight *
      (profile.goal === "fatloss" ? 1.8 : 1.6);
  }

  protein = Math.round(
    Math.max(profile.weight * 1.2, Math.min(protein, profile.weight * 2.2))
  );

  const fat = Math.round(profile.weight * 0.8);
  const calorieTarget = Math.round(calories);
  const carbs = Math.max(
    0,
    Math.round((calorieTarget - protein * 4 - fat * 9) / 4)
  );

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calories: calorieTarget,
    protein,
    fat,
    carbs,
    leanMass: profile.bodyFat == null
      ? null
      : Math.round(profile.weight * (1 - profile.bodyFat / 100) * 10) / 10
  };
}

function showTab(tab) {
  document.querySelectorAll(".tab-content").forEach(section => {
    section.classList.toggle("hidden", section.id !== tab);
  });

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function message(text, error = false) {
  const element = $("profileMessage");
  element.textContent = text;
  element.style.color = error ? "#ff8393" : "#4cdda3";
}

function updateSwitcher() {
  const select = $("profileSwitcher");
  select.innerHTML = "";

  if (!profiles.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Create profile";
    select.appendChild(option);
    select.disabled = true;
    return;
  }

  select.disabled = false;

  profiles.forEach(profile => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name;
    select.appendChild(option);
  });

  select.value = activeProfileId;
}

function fillForm(profile) {
  $("profileId").value = profile?.id || "";
  $("name").value = profile?.name || "";
  $("age").value = profile?.age ?? "";
  $("sex").value = profile?.sex || "male";
  $("height").value = profile?.height ?? "";
  $("weight").value = profile?.weight ?? "";
  $("bodyFat").value = profile?.bodyFat ?? "";
  $("activity").value = String(profile?.activity ?? 1.55);
  $("goal").value = profile?.goal || "fatloss";
  $("diet").value = profile?.diet || "vegetarian";
  $("lactose").value = profile?.lactose || "normal";
  $("meals").value = String(profile?.meals || 4);
  $("allergies").value = profile?.allergies || "";

  $("deleteProfileBtn").disabled = !profile;
}

function readForm() {
  const previous = profiles.find(p => p.id === $("profileId").value);
  const bodyFatValue = $("bodyFat").value.trim();

  return {
    id: $("profileId").value || makeId(),
    name: $("name").value.trim(),
    age: Number($("age").value),
    sex: $("sex").value,
    height: Number($("height").value),
    weight: Number($("weight").value),
    bodyFat: bodyFatValue === "" ? null : Number(bodyFatValue),
    activity: Number($("activity").value),
    goal: $("goal").value,
    diet: $("diet").value,
    lactose: $("lactose").value,
    meals: Number($("meals").value),
    allergies: $("allergies").value.trim(),
    level: previous?.level || 1,
    xp: previous?.xp || 0,
    createdAt: previous?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function validate(profile) {
  if (!profile.name) return "Enter a hunter name.";
  if (!Number.isFinite(profile.age) || profile.age < 15 || profile.age > 100) {
    return "Enter a valid age between 15 and 100.";
  }
  if (!Number.isFinite(profile.height) || profile.height < 100 || profile.height > 250) {
    return "Enter a valid height.";
  }
  if (!Number.isFinite(profile.weight) || profile.weight < 30 || profile.weight > 300) {
    return "Enter a valid weight.";
  }
  if (profile.bodyFat !== null &&
      (!Number.isFinite(profile.bodyFat) ||
       profile.bodyFat < 3 || profile.bodyFat > 70)) {
    return "Enter a valid body-fat percentage or leave it blank.";
  }
  return "";
}

function renderDashboard(profile) {
  if (!profile) {
    $("dashboardName").textContent = "Hunter";
    $("heroName").textContent = "NEW HUNTER";
    $("hunterRank").textContent = "UNRANKED";
    $("hunterLevel").textContent = "01";
    $("xpText").textContent = "0 / 100 XP";
    $("xpFill").style.width = "0%";

    $("dashWeight").textContent = "—";
    $("dashFat").textContent = "—";
    $("dashHeight").textContent = "—";
    $("dashCalories").textContent = "—";

    $("dashboardGoal").textContent = "Register your hunter";
    $("dashboardSummary").textContent =
      "Create a profile to activate your personalised nutrition protocol.";

    $("profileStatus").textContent = "NOT SET";
    $("nutritionStatus").textContent = "LOCKED";
    return;
  }

  const result = calculate(profile);
  const level = profile.level || 1;
  const xp = profile.xp || 0;

  $("dashboardName").textContent = profile.name;
  $("heroName").textContent = profile.name;
  $("hunterRank").textContent = rankFor(level);
  $("hunterLevel").textContent = String(level).padStart(2, "0");

  $("xpText").textContent = xp + " / 100 XP";
  $("xpFill").style.width = Math.min(xp, 100) + "%";

  $("dashWeight").textContent = profile.weight;
  $("dashFat").textContent = profile.bodyFat ?? "—";
  $("dashHeight").textContent = profile.height;
  $("dashCalories").textContent = result.calories.toLocaleString("en-IN");

  $("dashboardGoal").textContent = goalName(profile.goal);
  $("dashboardSummary").textContent =
    "Estimated daily energy: " + result.calories.toLocaleString("en-IN") +
    " kcal. Your protein target is " + result.protein + " g per day.";

  $("profileStatus").textContent = "ACTIVE";
  $("nutritionStatus").textContent = "GENERATED";
}

function mealIdeas(profile) {
  const suggestions = {
    vegetarian: [
      ["Breakfast", "Oats with Greek yogurt or a suitable alternative, fruit and seeds."],
      ["Lunch", "Dal, rice or roti, vegetables and curd if tolerated."],
      ["Snack", "Roasted chana, fruit, or a protein-rich yogurt alternative."],
      ["Dinner", "Paneer or tofu with vegetables and roti."],
      ["Extra protein", "Soya chunks, lentils, chickpeas, beans and tofu."]
    ],
    eggetarian: [
      ["Breakfast", "Eggs with oats or whole-grain toast and fruit."],
      ["Lunch", "Dal, rice or roti, vegetables and curd if tolerated."],
      ["Snack", "Boiled eggs, roasted chana or yogurt alternative."],
      ["Dinner", "Egg bhurji, tofu or paneer with vegetables and roti."],
      ["Extra protein", "Eggs, soya chunks, lentils, beans and tofu."]
    ],
    nonveg: [
      ["Breakfast", "Eggs, oats or whole-grain toast and fruit."],
      ["Lunch", "Chicken or fish, rice or roti and vegetables."],
      ["Snack", "Boiled eggs, roasted chana or yogurt if tolerated."],
      ["Dinner", "Chicken, fish, eggs or legumes with vegetables."],
      ["Extra protein", "Chicken, fish, eggs, lentils, beans and tofu."]
    ],
    vegan: [
      ["Breakfast", "Oats with fortified soy milk, fruit and seeds."],
      ["Lunch", "Dal, chickpeas or beans with rice or roti."],
      ["Snack", "Roasted chana, soy yogurt or tofu."],
      ["Dinner", "Tofu or soya chunks with vegetables and rice."],
      ["Extra protein", "Tofu, tempeh, soya chunks, lentils and beans."]
    ]
  };

  let items = suggestions[profile.diet] || suggestions.vegetarian;

  if (profile.lactose === "nodairy" || profile.lactose === "lactosefree") {
    items = items.map(([title, description]) => [
      title,
      description
        .replace(/Greek yogurt/gi, "soy yogurt")
        .replace(/curd if tolerated/gi, "dairy-free alternative")
        .replace(/yogurt if tolerated/gi, "soy yogurt")
        .replace(/paneer/gi, "tofu")
    ]);
  }

  if (profile.lactose === "limited") {
    items = items.map(([title, description]) => [
      title,
      description.replace(/curd if tolerated/gi, "a small portion of curd if tolerated")
    ]);
  }

  if (profile.allergies) {
    items = items.map(([title, description]) => [
      title,
      description + " Check ingredients carefully against your restrictions: " +
      profile.allergies + "."
    ]);
  }

  return items;
}

function renderNutrition(profile) {
  const empty = $("nutritionEmpty");
  const results = $("nutritionResults");

  if (!profile) {
    empty.classList.remove("hidden");
    results.classList.add("hidden");
    return;
  }

  const result = calculate(profile);

  empty.classList.add("hidden");
  results.classList.remove("hidden");

  $("targetCalories").textContent =
    result.calories.toLocaleString("en-IN") + " kcal";

  $("proteinTarget").textContent = result.protein;
  $("carbTarget").textContent = result.carbs;
  $("fatTarget").textContent = result.fat;

  $("bmrValue").textContent = result.bmr.toLocaleString("en-IN") + " kcal/day";
  $("tdeeValue").textContent = result.tdee.toLocaleString("en-IN") + " kcal/day";
  $("leanMassValue").textContent =
    result.leanMass === null ? "Not available" : result.leanMass + " kg";

  $("bodyFatNote").textContent = result.leanMass === null
    ? "Enter body-fat percentage in your profile to estimate lean body mass."
    : "Lean body mass is estimated from the body-fat percentage you entered.";

  const difference = result.calories - result.tdee;

  if (difference < 0) {
    $("calorieExplanation").textContent =
      "Estimated deficit of " + Math.abs(difference) +
      " kcal per day for your " + goalName(profile.goal).toLowerCase() + " goal.";
  } else if (difference > 0) {
    $("calorieExplanation").textContent =
      "Estimated surplus of " + difference +
      " kcal per day for your " + goalName(profile.goal).toLowerCase() + " goal.";
  } else {
    $("calorieExplanation").textContent =
      "Target set around estimated maintenance calories.";
  }

  const container = $("mealSuggestions");
  container.replaceChildren();

  const ideas = mealIdeas(profile).slice(0, profile.meals);

  ideas.forEach(([title, description]) => {
    const item = document.createElement("div");
    item.className = "meal-item";

    const heading = document.createElement("strong");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = description;

    item.append(heading, paragraph);
    container.appendChild(item);
  });

  $("nutritionDisclaimer").textContent =
    "Calorie and macro targets are estimates, not medical prescriptions. " +
    "The Mifflin-St Jeor equation estimates resting energy expenditure, " +
    "and the activity multiplier estimates maintenance needs. " +
    "Review your weight and training trends over several weeks before adjusting targets. " +
    "Food suggestions are not allergy-verified; always check ingredient labels.";
}

function renderApp() {
  const profile = activeProfile();

  updateSwitcher();
  renderDashboard(profile);
  renderNutrition(profile);
  fillForm(profile);

  if (profile) {
    $("deleteProfileBtn").disabled = false;
    $("deleteProfileBtn").style.opacity = "1";
  } else {
    $("deleteProfileBtn").disabled = true;
    $("deleteProfileBtn").style.opacity = ".45";
  }
}

function saveProfile(event) {
  event.preventDefault();

  const profile = readForm();
  const error = validate(profile);

  if (error) {
    message(error, true);
    return;
  }

  const index = profiles.findIndex(p => p.id === profile.id);

  if (index >= 0) {
    profiles[index] = profile;
  } else {
    profiles.push(profile);
  }

  if (!persistProfiles()) return;

  activeProfileId = profile.id;

  try {
    localStorage.setItem(ACTIVE_KEY, activeProfileId);
  } catch (error) {
    console.warn(error);
  }

  renderApp();
  message("Profile saved successfully.");
}

function newProfile() {
  $("profileForm").reset();
  $("profileId").value = "";
  $("activity").value = "1.55";
  $("sex").value = "male";
  $("goal").value = "fatloss";
  $("diet").value = "vegetarian";
  $("lactose").value = "normal";
  $("meals").value = "4";

  message("Enter the new hunter's details.");
  $("name").focus();
}

function deleteProfile() {
  const profile = activeProfile();
  if (!profile) return;

  const confirmed = window.confirm(
    'Delete "' + profile.name +
    '" permanently from this browser? This cannot be undone.'
  );

  if (!confirmed) return;

  const previous = profiles;
  profiles = profiles.filter(p => p.id !== profile.id);

  if (!persistProfiles()) {
    profiles = previous;
    return;
  }

  const next = profiles[0] || null;
  activeProfileId = next ? next.id : null;

  try {
    if (activeProfileId) {
      localStorage.setItem(ACTIVE_KEY, activeProfileId);
    } else {
      localStorage.removeItem(ACTIVE_KEY);
    }
  } catch (error) {
    console.warn(error);
  }

  renderApp();
  message(next
    ? "Profile deleted. Switched to " + next.name + "."
    : "Profile deleted. You can now create a new profile.");
}

function initialise() {
  // Repair invalid or missing active profile without recursive rendering.
  if (!profiles.some(p => p.id === activeProfileId)) {
    activeProfileId = profiles[0]?.id || null;
  }

  try {
    if (activeProfileId) {
      localStorage.setItem(ACTIVE_KEY, activeProfileId);
    } else {
      localStorage.removeItem(ACTIVE_KEY);
    }
  } catch (error) {
    console.warn(error);
  }

  $("todayDate").textContent = new Date().toLocaleDateString(
    undefined,
    { weekday: "short", day: "numeric", month: "short", year: "numeric" }
  ).toUpperCase();

  document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => showTab(button.dataset.tab));
  });

  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => showTab(button.dataset.go));
  });

  $("profileSwitcher").addEventListener("change", event => {
    setActive(event.target.value);
    message("");
  });

  $("profileForm").addEventListener("submit", saveProfile);
  $("newProfileBtn").addEventListener("click", newProfile);
  $("deleteProfileBtn").addEventListener("click", deleteProfile);

  renderApp();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialise);
} else {
  initialise();
}