"use strict";

/*
 * HUNTER SYSTEM
 * Local-only profile and nutrition planner.
 * No external API or server connection.
 */

const STORAGE_KEY = "hunterFitnessProfiles_v1";
const ACTIVE_KEY = "hunterFitnessActiveProfile_v1";

const $ = (id) => document.getElementById(id);

let profiles = loadProfiles();
let activeProfileId = localStorage.getItem(ACTIVE_KEY);

function createId() {
  return "hunter_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}

function loadProfiles() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not load profiles:", error);
    return [];
  }
}

function saveProfiles() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
}

function getActiveProfile() {
  return profiles.find((profile) => profile.id === activeProfileId) || null;
}

function setActiveProfile(id) {
  activeProfileId = id;
  if (id) {
    localStorage.setItem(ACTIVE_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_KEY);
  }
  renderApp();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(message, isError = false) {
  const element = $("profileMessage");
  element.textContent = message;
  element.style.color = isError ? "#ff7b89" : "#53d9a0";
}

function getRank(level) {
  if (level >= 51) return "S-RANK HUNTER";
  if (level >= 36) return "A-RANK HUNTER";
  if (level >= 21) return "B-RANK HUNTER";
  if (level >= 11) return "C-RANK HUNTER";
  if (level >= 6) return "D-RANK HUNTER";
  return "E-RANK HUNTER";
}

function showTab(tabName) {
  document.querySelectorAll(".tab-content").forEach((section) => {
    section.classList.toggle("hidden", section.id !== tabName);
  });

  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tabName);
  });
}

function populateProfileSwitcher() {
  const select = $("profileSwitcher");
  select.innerHTML = "";

  if (!profiles.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No profiles";
    select.appendChild(option);
    select.disabled = true;
    return;
  }

  select.disabled = false;

  profiles.forEach((profile) => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name;
    select.appendChild(option);
  });

  select.value = activeProfileId;
}

function fillProfileForm(profile) {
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
}

function readProfileForm() {
  const bodyFatInput = $("bodyFat").value.trim();

  return {
    id: $("profileId").value || createId(),
    name: $("name").value.trim(),
    age: Number($("age").value),
    sex: $("sex").value,
    height: Number($("height").value),
    weight: Number($("weight").value),
    bodyFat: bodyFatInput === "" ? null : Number(bodyFatInput),
    activity: Number($("activity").value),
    goal: $("goal").value,
    diet: $("diet").value,
    lactose: $("lactose").value,
    meals: Number($("meals").value),
    allergies: $("allergies").value.trim(),
    level: getActiveProfile()?.level || 1,
    createdAt: getActiveProfile()?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function validateProfile(profile) {
  if (!profile.name) return "Enter a hunter name.";
  if (!Number.isFinite(profile.age) || profile.age < 15 || profile.age > 100) {
    return "Age must be between 15 and 100.";
  }
  if (!Number.isFinite(profile.height) || profile.height < 100 || profile.height > 250) {
    return "Height must be between 100 and 250 cm.";
  }
  if (!Number.isFinite(profile.weight) || profile.weight < 30 || profile.weight > 300) {
    return "Weight must be between 30 and 300 kg.";
  }
  if (profile.bodyFat !== null &&
      (!Number.isFinite(profile.bodyFat) || profile.bodyFat < 3 || profile.bodyFat > 70)) {
    return "Body-fat percentage must be between 3 and 70, or left blank.";
  }
  return "";
}

/*
 * Mifflin-St Jeor equation.
 * These are estimates, not measured metabolic rates.
 */
function calculateNutrition(profile) {
  const weight = profile.weight;
  const height = profile.height;
  const age = profile.age;

  const sexAdjustment = profile.sex === "male" ? 5 : -161;

  const bmr = (10 * weight) + (6.25 * height) - (5 * age) + sexAdjustment;
  const tdee = bmr * profile.activity;

  let calorieTarget = tdee;

  if (profile.goal === "fatloss") {
    calorieTarget = tdee * 0.85;
  } else if (profile.goal === "recomp") {
    calorieTarget = tdee * 0.95;
  } else if (profile.goal === "muscle") {
    calorieTarget = tdee * 1.08;
  }

  /*
   * Protein calculation:
   * When body fat is supplied, use estimated lean mass.
   * Otherwise use body weight.
   */
  const leanMass = profile.bodyFat !== null
    ? weight * (1 - profile.bodyFat / 100)
    : null;

  let protein;

  if (leanMass !== null) {
    protein = leanMass * 2.0;
  } else {
    const multiplier = profile.goal === "fatloss" ? 1.8 : 1.6;
    protein = weight * multiplier;
  }

  // Keep protein target within a practical general planning range.
  protein = Math.round(Math.max(weight * 1.2, Math.min(protein, weight * 2.2)));

  // General minimum fat planning target.
  const fat = Math.round(weight * 0.8);

  // Carbohydrates provide the remaining calories.
  const calories = Math.round(calorieTarget);
  const carbs = Math.max(0, Math.round((calories - (protein * 4) - (fat * 9)) / 4));

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calories,
    protein,
    fat,
    carbs,
    leanMass: leanMass === null ? null : Math.round(leanMass * 10) / 10
  };
}

function getGoalName(goal) {
  const names = {
    fatloss: "Fat Loss",
    recomp: "Body Recomposition",
    maintain: "Weight Maintenance",
    muscle: "Muscle Gain"
  };
  return names[goal] || "Fitness";
}

function getMealIdeas(profile) {
  const ideas = {
    vegetarian: [
      ["Breakfast", "Oats, Greek yogurt or a suitable dairy alternative, fruit, and seeds."],
      ["Lunch", "Dal, rice or roti, vegetables, and curd if tolerated."],
      ["Snack", "Roasted chana, fruit, or a protein-rich yogurt alternative."],
      ["Dinner", "Paneer or tofu, vegetables, and roti."],
      ["Extra protein options", "Soya chunks, lentils, beans, chickpeas, tofu and dairy products if tolerated."]
    ],
    eggetarian: [
      ["Breakfast", "Eggs with whole-grain toast or oats and fruit."],
      ["Lunch", "Dal, rice or roti, vegetables, and curd if tolerated."],
      ["Snack", "Boiled eggs, roasted chana, or a protein-rich yogurt alternative."],
      ["Dinner", "Egg bhurji, tofu or paneer with vegetables and roti."],
      ["Extra protein options", "Eggs, soya chunks, lentils, beans, tofu and dairy products if tolerated."]
    ],
    nonveg: [
      ["Breakfast", "Eggs, oats or whole-grain toast, and fruit."],
      ["Lunch", "Chicken or fish, rice or roti, and vegetables."],
      ["Snack", "Greek yogurt if tolerated, boiled eggs, or roasted chana."],
      ["Dinner", "Chicken, fish, eggs or legumes with vegetables and a carbohydrate source."],
      ["Extra protein options", "Chicken, fish, eggs, lentils, beans, tofu and dairy products if tolerated."]
    ],
    vegan: [
      ["Breakfast", "Oats with fortified soy milk, fruit, and seeds."],
      ["Lunch", "Dal, chickpeas or beans with rice or roti and vegetables."],
      ["Snack", "Roasted chana, soy yogurt, or tofu."],
      ["Dinner", "Tofu or soya chunks with vegetables and rice or roti."],
      ["Extra protein options", "Tofu, tempeh, soya chunks, lentils, beans, chickpeas and soy products."]
    ]
  };

  const meals = ideas[profile.diet] || ideas.vegetarian;

  if (profile.lactose === "nodairy" || profile.lactose === "lactosefree") {
    return meals.map(([title, description]) => [
      title,
      description
        .replace(/Greek yogurt or a suitable dairy alternative/gi, "soy yogurt or a suitable dairy-free alternative")
        .replace(/curd if tolerated/gi, "a dairy-free alternative")
        .replace(/Greek yogurt if tolerated/gi, "soy yogurt")
        .replace(/dairy products if tolerated/gi, "dairy-free alternatives")
        .replace(/dairy products/gi, "dairy-free alternatives")
    ]);
  }

  if (profile.lactose === "limited") {
    return meals.map(([title, description]) => [
      title,
      description.replace(/curd if tolerated/gi, "a small portion of curd if tolerated")
    ]);
  }

  return meals;
}

function applyAvoidanceNotes(meals, allergies) {
  if (!allergies) return meals;

  return meals.map(([title, description]) => [
    title,
    description + " Check ingredient labels and exclude any foods that match your stated restrictions: " + allergies + "."
  ]);
}

function renderNutrition(profile) {
  if (!profile) {
    $("nutritionEmpty").classList.remove("hidden");
    $("nutritionResults").classList.add("hidden");
    return;
  }

  const result = calculateNutrition(profile);

  $("nutritionEmpty").classList.add("hidden");
  $("nutritionResults").classList.remove("hidden");

  $("targetCalories").textContent = result.calories.toLocaleString("en-IN") + " kcal";
  $("proteinTarget").textContent = result.protein;
  $("carbTarget").textContent = result.carbs;
  $("fatTarget").textContent = result.fat;

  $("bmrValue").textContent = result.bmr.toLocaleString("en-IN") + " kcal/day";
  $("tdeeValue").textContent = result.tdee.toLocaleString("en-IN") + " kcal/day";

  $("leanMassValue").textContent = result.leanMass === null
    ? "Not available"
    : result.leanMass + " kg";

  $("bodyFatNote").textContent = result.leanMass === null
    ? "Add body-fat percentage in your profile to estimate lean body mass. This measurement is optional."
    : "Lean body mass is estimated from the body-fat percentage you entered. Measurement accuracy affects the result.";

  const difference = result.calories - result.tdee;
  let explanation = "Estimated maintenance calories are your starting reference.";

  if (difference < 0) {
    explanation = "This target uses an estimated " + Math.abs(difference) +
      " kcal daily deficit for " + getGoalName(profile.goal).toLowerCase() + ".";
  } else if (difference > 0) {
    explanation = "This target uses an estimated " + difference +
      " kcal daily surplus for " + getGoalName(profile.goal).toLowerCase() + ".";
  } else {
    explanation = "This target is set around estimated maintenance for weight maintenance.";
  }

  $("calorieExplanation").textContent = explanation;

  let meals = applyAvoidanceNotes(getMealIdeas(profile), profile.allergies);
  const mealCount = profile.meals;

  const mealContainer = $("mealSuggestions");
  mealContainer.innerHTML = "";

  const displayedMeals = meals.slice(0, mealCount);

  displayedMeals.forEach(([title, description]) => {
    const item = document.createElement("div");
    item.className = "meal-item";

    const heading = document.createElement("strong");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = description;

    item.appendChild(heading);
    item.appendChild(paragraph);
    mealContainer.appendChild(item);
  });

  if (mealCount > displayedMeals.length) {
    const extra = document.createElement("div");
    extra.className = "meal-item";
    extra.innerHTML = "<strong>Additional meal slots</strong><p>Distribute your remaining protein and calories across additional snacks or meals.</p>";
    mealContainer.appendChild(extra);
  }

  $("nutritionDisclaimer").textContent =
    "These recommendations are estimates based on the profile information entered. " +
    "They are not medical advice. Adjust targets using several weeks of weight and performance trends. " +
    "Body-fat readings from consumer devices can be inaccurate. " +
    "Allergy notes are reminders, not automatic safety verification. " +
    "Do not use this planner as a substitute for clinical nutrition advice.";
}

function renderDashboard(profile) {
  if (!profile) {
    $("hunterName").textContent = "New Hunter";
    $("hunterRank").textContent = "PROFILE NOT CREATED";
    $("hunterLevel").textContent = "—";
    $("dashWeight").textContent = "—";
    $("dashFat").textContent = "—";
    $("dashHeight").textContent = "—";
    $("dashCalories").textContent = "—";
    $("dashboardGoal").textContent = "Register your hunter profile";
    $("dashboardSummary").textContent =
      "Add your body measurements and activity level to generate nutrition recommendations.";
    return;
  }

  const nutrition = calculateNutrition(profile);

  $("hunterName").textContent = profile.name;
  $("hunterRank").textContent = getRank(profile.level || 1);
  $("hunterLevel").textContent = profile.level || 1;

  $("dashWeight").textContent = profile.weight;
  $("dashFat").textContent = profile.bodyFat ?? "—";
  $("dashHeight").textContent = profile.height;
  $("dashCalories").textContent = nutrition.calories.toLocaleString("en-IN");

  $("dashboardGoal").textContent = getGoalName(profile.goal);
  $("dashboardSummary").textContent =
    "Your estimated daily target is " + nutrition.calories.toLocaleString("en-IN") +
    " kcal, including " + nutrition.protein + " g protein. Review your Nutrition Protocol for the full breakdown.";
}

function renderApp() {
  if (!profiles.some((profile) => profile.id === activeProfileId)) {
    setActiveProfile(profiles[0]?.id || null);
    return;
  }

  const profile = getActiveProfile();

  populateProfileSwitcher();
  renderDashboard(profile);
  renderNutrition(profile);

  if (profile) {
    fillProfileForm(profile);
    $("deleteProfileBtn").disabled = false;
    $("deleteProfileBtn").style.opacity = "1";
  } else {
    fillProfileForm(null);
    $("deleteProfileBtn").disabled = true;
    $("deleteProfileBtn").style.opacity = "0.5";
  }
}

function saveProfile(event) {
  event.preventDefault();

  const profile = readProfileForm();
  const error = validateProfile(profile);

  if (error) {
    showMessage(error, true);
    return;
  }

  const existingIndex = profiles.findIndex((item) => item.id === profile.id);

  if (existingIndex >= 0) {
    profiles[existingIndex] = profile;
  } else {
    profiles.push(profile);
  }

  saveProfiles();
  setActiveProfile(profile.id);
  showMessage("Hunter profile saved successfully.");
}

function startNewProfile() {
  $("profileForm").reset();
  $("profileId").value = "";
  $("activity").value = "1.55";
  $("sex").value = "male";
  $("goal").value = "fatloss";
  $("diet").value = "vegetarian";
  $("lactose").value = "normal";
  $("meals").value = "4";
  showMessage("Enter details for the new hunter profile.");
  $("name").focus();
}

function deleteCurrentProfile() {
  const profile = getActiveProfile();

  if (!profile) return;

  const confirmed = window.confirm(
    'Permanently delete "' + profile.name +
    '" and its locally stored profile data? This cannot be undone.'
  );

  if (!confirmed) return;

  profiles = profiles.filter((item) => item.id !== profile.id);
  saveProfiles();

  const nextProfile = profiles[0] || null;
  setActiveProfile(nextProfile?.id || null);

  showMessage(
    nextProfile
      ? "Profile deleted. Switched to " + nextProfile.name + "."
      : "Profile deleted. Create a new hunter profile."
  );
}

function initialise() {
  if (!profiles.length) {
    setActiveProfile(null);
  } else if (!profiles.some((profile) => profile.id === activeProfileId)) {
    setActiveProfile(profiles[0].id);
  }

  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => showTab(button.dataset.tab));
  });

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showTab(button.dataset.go));
  });

  $("profileSwitcher").addEventListener("change", (event) => {
    setActiveProfile(event.target.value);
    showMessage("");
  });

  $("profileForm").addEventListener("submit", saveProfile);
  $("newProfileBtn").addEventListener("click", startNewProfile);
  $("deleteProfileBtn").addEventListener("click", deleteCurrentProfile);

  renderApp();
}

document.addEventListener("DOMContentLoaded", initialise);