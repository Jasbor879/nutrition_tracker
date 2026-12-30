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
let pendingDeleteProfileId = null;
let toastTimeout = null;

/* =========================================
   DATABASE
========================================= */

function openDatabase() {
    return new Promise((resolve, reject) => {
        if (!("indexedDB" in window)) {
            reject(new Error("IndexedDB is not supported."));
            return;
        }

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

        request.onsuccess = () => {
            const database = request.result;

            database.onversionchange = () => {
                database.close();
                showToast("Database updated. Please reload the app.");
            };

            resolve(database);
        };

        request.onerror = () => reject(request.error);
        request.onblocked = () => {
            reject(new Error("Database is blocked by another app tab."));
        };
    });
}

function dbRequest(storeName, mode, operation) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error("Database is not available."));
            return;
        }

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

        transaction.onerror = () => reject(transaction.error);
    });
}

async function saveProfile(profile) {
    if (storageMode === "indexedDB") {
        await dbRequest(
            "profiles",
            "readwrite",
            store => store.put(profile)
        );

        return;
    }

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

async function saveActiveProfile() {
    if (storageMode === "indexedDB") {
        await dbRequest(
            "settings",
            "readwrite",
            store => store.put({
                key: "activeProfileId",
                value: activeProfileId
            })
        );
    } else {
        localStorage.setItem(
            "hunterActiveProfileId",
            activeProfileId || ""
        );
    }
}

async function deleteProfileFromDatabase(profileId) {
    if (storageMode === "indexedDB") {
        await dbRequest(
            "profiles",
            "readwrite",
            store => store.delete(profileId)
        );
    } else {
        const saved = JSON.parse(
            localStorage.getItem("hunterProfiles") || "[]"
        );

        localStorage.setItem(
            "hunterProfiles",
            JSON.stringify(
                saved.filter(profile => profile.id !== profileId)
            )
        );
    }
}

/* =========================================
   INITIALISE STORAGE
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

        /*
         * Migrate profiles from the earlier version.
         * Existing profile records are retained.
         */

        if (profiles.length === 0) {
            const oldProfiles = JSON.parse(
                localStorage.getItem("fitnessProfiles") || "[]"
            );

            for (const old of oldProfiles) {
                const migrated = {
                    ...old,
                    id: old.id || crypto.randomUUID(),
                    name: old.name || "Hunter",
                    goals: Array.isArray(old.goals)
                        ? old.goals
                        : old.goal
                            ? [old.goal]
                            : ["General fitness"],
                    xp: Number(old.xp) || 0,
                    createdAt: old.createdAt || new Date().toISOString()
                };

                await saveProfile(migrated);
                profiles.push(migrated);
            }

            const oldActive = localStorage.getItem("activeProfileId");

            if (
                oldActive &&
                profiles.some(profile => profile.id === oldActive)
            ) {
                activeProfileId = oldActive;
                await saveActiveProfile();
            }
        }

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

        } catch (storageError) {
            console.error(storageError);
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

    await requestPersistentStorage();

    refreshApp();
    updateStorageDescription();
}

/* =========================================
   PERSISTENT STORAGE
========================================= */

async function requestPersistentStorage() {
    if (!navigator.storage || !navigator.storage.persist) {
        return;
    }

    try {
        const alreadyPersistent = await navigator.storage.persisted();

        if (!alreadyPersistent) {
            await navigator.storage.persist();
        }
    } catch (error) {
        console.warn("Persistent storage request failed:", error);
    }
}

function updateStorageDescription() {
    const description = document.getElementById("storageDescription");
    const status = document.getElementById("storageStatus");

    if (storageMode === "indexedDB") {
        description.textContent =
            "Your profiles are stored in this device's browser database (IndexedDB). They are not uploaded to the public website. Export a backup regularly because browser data can still be cleared.";

        status.textContent = "LOCAL DEVICE";
    } else {
        description.textContent =
            "IndexedDB is unavailable. The app is using local browser storage as a fallback. Export a backup regularly.";

        status.textContent = "LOCAL FALLBACK";
    }
}

/* =========================================
   PROFILE HELPERS
========================================= */

function getActiveProfile() {
    return profiles.find(
        profile => profile.id === activeProfileId
    ) || null;
}

function normaliseGoals(goals) {
    if (!Array.isArray(goals)) {
        return [];
    }

    return goals.map(goal => String(goal));
}

function getSelectedGoals() {
    return Array.from(
        document.querySelectorAll(
            'input[name="profileGoals"]:checked'
        )
    ).map(input => input.value);
}

function setSelectedGoals(goals) {
    const selected = normaliseGoals(goals);

    document.querySelectorAll(
        'input[name="profileGoals"]'
    ).forEach(input => {
        input.checked = selected.includes(input.value);
    });
}

function profileHasMeasurements(profile) {
    return (
        Number(profile.height) > 0 &&
        Number(profile.weight) > 0 &&
        Number(profile.bodyFat) > 0 &&
        Number(profile.bodyFat) < 100 &&
        Boolean(profile.activityLevel)
    );
}

function formatNumber(value) {
    return Math.round(Number(value) || 0).toLocaleString("en-IN");
}

/* =========================================
   PROFILE CALCULATIONS
========================================= */

function calculateTargets(profile) {
    if (!profileHasMeasurements(profile)) {
        return null;
    }

    const weight = Number(profile.weight);
    const bodyFat = Number(profile.bodyFat);

    /*
     * Katch-McArdle equation:
     * BMR = 370 + (21.6 x lean body mass in kg)
     */

    const leanBodyMass = weight * (1 - bodyFat / 100);
    const bmr = 370 + (21.6 * leanBodyMass);

    const activityMultipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        very: 1.725
    };

    const activityMultiplier =
        activityMultipliers[profile.activityLevel] || 1.2;

    const maintenanceCalories = bmr * activityMultiplier;

    const goals = normaliseGoals(profile.goals);

    let calorieAdjustment = 0;

    /*
     * Fat loss takes priority if both fat loss
     * and muscle gain are selected.
     */

    if (goals.includes("Fat loss")) {
        calorieAdjustment = -0.15;
    } else if (goals.includes("Muscle gain")) {
        calorieAdjustment = 0.08;
    }

    const calories = Math.round(
        maintenanceCalories * (1 + calorieAdjustment)
    );

    let proteinMultiplier = 1.6;

    if (
        goals.includes("Fat loss") ||
        goals.includes("Muscle gain")
    ) {
        proteinMultiplier = 2.0;
    } else if (
        goals.includes("Strength") ||
        goals.includes("Endurance")
    ) {
        proteinMultiplier = 1.8;
    }

    const protein = Math.round(weight * proteinMultiplier);

    /*
     * Fat target is approximately 25% of calories.
     * Remaining calories are allocated to carbohydrates.
     */

    const fats = Math.round(
        (calories * 0.25) / 9
    );

    const carbs = Math.max(
        0,
        Math.round(
            (calories - (protein * 4) - (fats * 9)) / 4
        )
    );

    return {
        bmr: Math.round(bmr),
        maintenanceCalories: Math.round(maintenanceCalories),
        calories,
        protein,
        fats,
        carbs,
        leanBodyMass: Math.round(leanBodyMass * 10) / 10,
        proteinMultiplier,
        calorieAdjustment
    };
}

/* =========================================
   WORKOUT RECOMMENDATIONS
========================================= */

function getWorkoutRecommendations(profile) {
    const goals = normaliseGoals(profile.goals);
    const recommendations = [];

    const strengthSelected = goals.includes("Strength");
    const muscleSelected = goals.includes("Muscle gain");
    const enduranceSelected = goals.includes("Endurance");
    const flexibilitySelected = goals.includes("Flexibility");
    const fatLossSelected = goals.includes("Fat loss");
    const generalSelected = goals.includes("General fitness");

    if (strengthSelected || muscleSelected) {
        recommendations.push({
            title: "Strength and resistance training",
            detail: "3–4 sessions per week. Prioritise compound movements, progressive overload and adequate recovery."
        });
    }

    if (enduranceSelected || fatLossSelected) {
        recommendations.push({
            title: "Cardiovascular conditioning",
            detail: "2–3 sessions per week. Combine moderate-intensity conditioning with optional short interval sessions according to recovery."
        });
    }

    if (flexibilitySelected) {
        recommendations.push({
            title: "Mobility and flexibility",
            detail: "10–15 minutes on 4–6 days per week. Focus on controlled mobility, range of motion and stretching."
        });
    }

    if (generalSelected) {
        recommendations.push({
            title: "General fitness",
            detail: "Aim for a balanced routine with resistance training, cardiovascular exercise and regular mobility work."
        });
    }

    if (recommendations.length === 0) {
        recommendations.push({
            title: "Balanced training",
            detail: "Start with 3 structured sessions per week, combining resistance training, conditioning and mobility."
        });
    }

    let weeklyDays = 3;

    if (strengthSelected && enduranceSelected) {
        weeklyDays = 4;
    } else if (strengthSelected || muscleSelected) {
        weeklyDays = 4;
    } else if (enduranceSelected || fatLossSelected) {
        weeklyDays = 4;
    }

    return {
        weeklyDays,
        recommendations
    };
}

/* =========================================
   CREATE / EDIT PROFILE
========================================= */

function openProfileDialog(profile = null) {
    const dialog = document.getElementById("profileDialog");
    const form = document.getElementById("profileForm");

    form.reset();

    document.getElementById("editingProfileId").value =
        profile?.id || "";

    document.getElementById("profileDialogTitle").textContent =
        profile ? "Edit profile" : "Create profile";

    document.getElementById("profileNameInput").value =
        profile?.name || "";

    document.getElementById("profileHeight").value =
        profile?.height ?? "";

    document.getElementById("profileWeight").value =
        profile?.weight ?? "";

    document.getElementById("profileBodyFat").value =
        profile?.bodyFat ?? "";

    document.getElementById("profileActivity").value =
        profile?.activityLevel || "";

    setSelectedGoals(profile?.goals || []);

    if (!dialog.open) {
        dialog.showModal();
    }
}

function closeProfileDialog() {
    document.getElementById("profileDialog").close();
}

async function handleProfileSubmit(event) {
    event.preventDefault();

    const editingId =
        document.getElementById("editingProfileId").value;

    const name =
        document.getElementById("profileNameInput").value.trim();

    const height =
        Number(document.getElementById("profileHeight").value);

    const weight =
        Number(document.getElementById("profileWeight").value);

    const bodyFat =
        Number(document.getElementById("profileBodyFat").value);

    const activityLevel =
        document.getElementById("profileActivity").value;

    const goals = getSelectedGoals();

    if (!name) {
        showToast("Enter a profile name.");
        return;
    }

    if (
        !Number.isFinite(height) ||
        height < 100 ||
        height > 250
    ) {
        showToast("Enter a valid height.");
        return;
    }

    if (
        !Number.isFinite(weight) ||
        weight < 25 ||
        weight > 350
    ) {
        showToast("Enter a valid weight.");
        return;
    }

    if (
        !Number.isFinite(bodyFat) ||
        bodyFat < 2 ||
        bodyFat > 70
    ) {
        showToast("Enter a valid body-fat percentage.");
        return;
    }

    if (!activityLevel) {
        showToast("Select your activity level.");
        return;
    }

    if (goals.length === 0) {
        showToast("Select at least one fitness goal.");
        return;
    }

    const existingProfile = editingId
        ? profiles.find(profile => profile.id === editingId)
        : null;

    const profile = {
        ...(existingProfile || {}),
        id: existingProfile?.id || crypto.randomUUID(),
        name,
        height,
        weight,
        bodyFat,
        activityLevel,
        goals,
        xp: Number(existingProfile?.xp) || 0,
        createdAt:
            existingProfile?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    try {
        await saveProfile(profile);

        const existingIndex = profiles.findIndex(
            item => item.id === profile.id
        );

        if (existingIndex >= 0) {
            profiles[existingIndex] = profile;
        } else {
            profiles.push(profile);
        }

        activeProfileId = profile.id;
        await saveActiveProfile();

        closeProfileDialog();
        refreshApp();

        showToast(
            existingProfile
                ? "Hunter profile updated."
                : "Hunter profile created."
        );

    } catch (error) {
        console.error("Profile save failed:", error);
        showToast("Could not save profile. Check device storage.");
    }
}

/* =========================================
   PROFILE MANAGEMENT
========================================= */

function openProfilesDialog() {
    renderProfileList();

    const dialog = document.getElementById("profilesDialog");

    if (!dialog.open) {
        dialog.showModal();
    }
}

function renderProfileList() {
    const list = document.getElementById("profileList");
    list.replaceChildren();

    if (profiles.length === 0) {
        const empty = document.createElement("div");
        empty.className = "profile-list-empty";
        empty.textContent = "No profiles created yet.";
        list.appendChild(empty);
        return;
    }

    profiles.forEach(profile => {
        const item = document.createElement("div");

        item.className = "profile-list-item";

        if (profile.id === activeProfileId) {
            item.classList.add("selected");
        }

        const selectButton = document.createElement("button");
        selectButton.type = "button";
        selectButton.className = "profile-select";
        selectButton.dataset.action = "select";
        selectButton.dataset.id = profile.id;

        const name = document.createElement("strong");
        name.textContent = profile.name;

        const status = document.createElement("small");
        status.textContent =
            profile.id === activeProfileId
                ? "CURRENT HUNTER"
                : "TAP TO SWITCH";

        selectButton.append(name, status);

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "profile-edit-btn";
        editButton.textContent = "EDIT";
        editButton.dataset.action = "edit";
        editButton.dataset.id = profile.id;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "profile-delete-btn";
        deleteButton.textContent = "DELETE";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = profile.id;

        item.append(
            selectButton,
            editButton,
            deleteButton
        );

        list.appendChild(item);
    });
}

async function handleProfileListAction(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const profileId = button.dataset.id;

    const profile = profiles.find(
        item => item.id === profileId
    );

    if (!profile) {
        return;
    }

    if (action === "select") {
        activeProfileId = profile.id;

        try {
            await saveActiveProfile();
            refreshApp();
            renderProfileList();
            showToast(`${profile.name} selected.`);
        } catch (error) {
            console.error(error);
            showToast("Could not switch profile.");
        }

        return;
    }

    if (action === "edit") {
        document.getElementById("profilesDialog").close();
        openProfileDialog(profile);
        return;
    }

    if (action === "delete") {
        openDeleteConfirmation(profile);
    }
}

/* =========================================
   DELETE PROFILE
========================================= */

function openDeleteConfirmation(profile) {
    pendingDeleteProfileId = profile.id;

    document.getElementById("confirmMessage").textContent =
        `Delete the profile "${profile.name}" from this device? This action cannot be undone unless you have a backup.`;

    const dialog = document.getElementById("confirmDialog");

    if (!dialog.open) {
        dialog.showModal();
    }
}

function closeDeleteConfirmation() {
    pendingDeleteProfileId = null;
    document.getElementById("confirmDialog").close();
}

async function confirmDeleteProfile() {
    if (!pendingDeleteProfileId) {
        return;
    }

    const profileId = pendingDeleteProfileId;

    try {
        await deleteProfileFromDatabase(profileId);

        profiles = profiles.filter(
            profile => profile.id !== profileId
        );

        if (activeProfileId === profileId) {
            activeProfileId = profiles[0]?.id || null;
            await saveActiveProfile();
        }

        closeDeleteConfirmation();
        refreshApp();
        renderProfileList();

        showToast("Profile deleted from this device.");

    } catch (error) {
        console.error("Profile deletion failed:", error);
        showToast("Could not delete profile.");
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
   HUNTER ATTRIBUTES
========================================= */

function updateAttributes(profile) {
    const goals = normaliseGoals(profile?.goals);
    const xp = Number(profile?.xp) || 0;

    const base = Math.min(
        99,
        1 + Math.floor(xp / 100)
    );

    const strength = base +
        (goals.includes("Strength") ? 3 : 0) +
        (goals.includes("Muscle gain") ? 2 : 0);

    const endurance = base +
        (goals.includes("Endurance") ? 3 : 0) +
        (goals.includes("Fat loss") ? 1 : 0);

    const discipline = base +
        (goals.length > 0 ? 2 : 0);

    const mobility = base +
        (goals.includes("Flexibility") ? 3 : 0);

    document.getElementById("strengthStat").textContent =
        String(Math.min(99, strength)).padStart(2, "0");

    document.getElementById("enduranceStat").textContent =
        String(Math.min(99, endurance)).padStart(2, "0");

    document.getElementById("disciplineStat").textContent =
        String(Math.min(99, discipline)).padStart(2, "0");

    document.getElementById("mobilityStat").textContent =
        String(Math.min(99, mobility)).padStart(2, "0");
}

/* =========================================
   DASHBOARD
========================================= */

function updateDashboard() {
    const profile = getActiveProfile();

    const emptyPrompt = document.getElementById("emptyPrompt");

    if (!profile) {
        emptyPrompt.hidden = false;

        document.getElementById("profileAvatar").textContent = "?";
        document.getElementById("profileName").textContent =
            "No profile selected";

        document.getElementById("profileGoal").textContent =
            "Create a profile to begin";

        document.getElementById("hunterRank").textContent = "E-RANK";
        document.getElementById("hunterLevel").textContent = "01";
        document.getElementById("xpText").textContent = "0 / 100 XP";
        document.getElementById("xpBar").style.width = "0%";

        document.getElementById("calorieTarget").textContent = "—";
        document.getElementById("proteinTarget").textContent = "—";
        document.getElementById("carbTarget").textContent = "—";
        document.getElementById("fatTarget").textContent = "—";

        document.getElementById("goalList").replaceChildren();

        document.getElementById("dashboardWorkoutTarget").textContent =
            "Create a profile to receive your training targets.";

        updateAttributes(null);
        return;
    }

    emptyPrompt.hidden = true;

    document.getElementById("profileAvatar").textContent =
        profile.name.charAt(0).toUpperCase();

    document.getElementById("profileName").textContent =
        profile.name;

    document.getElementById("profileGoal").textContent =
        normaliseGoals(profile.goals).join(" · ") || "No goals selected";

    const stats = getHunterStats(profile.xp);

    document.getElementById("hunterRank").textContent =
        `${stats.rank}-RANK`;

    document.getElementById("hunterLevel").textContent =
        String(stats.level).padStart(2, "0");

    document.getElementById("xpText").textContent =
        `${stats.currentLevelXP} / 100 XP`;

    document.getElementById("xpBar").style.width =
        `${stats.percentage}%`;

    const goalList = document.getElementById("goalList");
    goalList.replaceChildren();

    normaliseGoals(profile.goals).forEach(goal => {
        const chip = document.createElement("span");
        chip.className = "goal-chip";
        chip.textContent = goal;
        goalList.appendChild(chip);
    });

    const targets = calculateTargets(profile);

    if (!targets) {
        document.getElementById("calorieTarget").textContent = "Update";
        document.getElementById("proteinTarget").textContent = "Update";
        document.getElementById("carbTarget").textContent = "Update";
        document.getElementById("fatTarget").textContent = "Update";

        document.getElementById("dashboardWorkoutTarget").textContent =
            "Complete your profile measurements and activity level to calculate your targets.";

    } else {
        document.getElementById("calorieTarget").textContent =
            formatNumber(targets.calories);

        document.getElementById("proteinTarget").textContent =
            formatNumber(targets.protein);

        document.getElementById("carbTarget").textContent =
            formatNumber(targets.carbs);

        document.getElementById("fatTarget").textContent =
            formatNumber(targets.fats);

        const workout = getWorkoutRecommendations(profile);

        document.getElementById("dashboardWorkoutTarget").innerHTML =
            `<strong>${workout.weeklyDays} training days per week</strong><br>` +
            `${workout.recommendations.length} training focus areas based on your goals.`;
    }

    updateAttributes(profile);
}

/* =========================================
   NUTRITION PAGE
========================================= */

function updateNutritionPage() {
    const profile = getActiveProfile();
    const targets = profile ? calculateTargets(profile) : null;

    const calorieElement =
        document.getElementById("nutritionCalories");

    if (!targets) {
        calorieElement.textContent = "—";
        document.getElementById("nutritionProtein").textContent = "—";
        document.getElementById("nutritionCarbs").textContent = "—";
        document.getElementById("nutritionFats").textContent = "—";

        document.getElementById("nutritionExplanation").textContent =
            "Create a complete profile with height, weight, body-fat percentage, activity level and goals to calculate your nutrition targets.";

        return;
    }

    calorieElement.textContent = formatNumber(targets.calories);

    document.getElementById("nutritionProtein").textContent =
        formatNumber(targets.protein);

    document.getElementById("nutritionCarbs").textContent =
        formatNumber(targets.carbs);

    document.getElementById("nutritionFats").textContent =
        formatNumber(targets.fats);

    const calorieDescription =
        targets.calorieAdjustment < 0
            ? "a moderate calorie deficit for fat loss"
            : targets.calorieAdjustment > 0
                ? "a modest calorie surplus for muscle gain"
                : "estimated maintenance calories";

    document.getElementById("nutritionExplanation").innerHTML =
        `Estimated resting energy expenditure: <strong>${formatNumber(targets.bmr)} kcal</strong> per day.<br><br>` +
        `Estimated maintenance calories: <strong>${formatNumber(targets.maintenanceCalories)} kcal</strong> per day.<br><br>` +
        `Your calorie target uses ${calorieDescription}. Protein is set at approximately <strong>${targets.proteinMultiplier} g per kg</strong> of body weight. Fat is allocated approximately 25% of daily calories, with the remaining calories assigned to carbohydrates.<br><br>` +
        `These are starting estimates. Monitor body-weight trends, training performance and recovery, then adjust targets as needed.`;
}

/* =========================================
   WORKOUT PAGE
========================================= */

function updateWorkoutPage() {
    const profile = getActiveProfile();
    const container =
        document.getElementById("workoutRecommendations");

    container.replaceChildren();

    if (!profile) {
        container.textContent =
            "Create a complete profile to receive your workout recommendations.";
        return;
    }

    const workout = getWorkoutRecommendations(profile);

    const summary = document.createElement("div");
    summary.className = "workout-item";

    const summaryTitle = document.createElement("strong");
    summaryTitle.textContent =
        `${workout.weeklyDays} recommended training days per week`;

    const summaryText = document.createElement("p");
    summaryText.textContent =
        "Adjust your weekly volume according to recovery, experience and available training time.";

    summary.append(summaryTitle, summaryText);
    container.appendChild(summary);

    workout.recommendations.forEach(recommendation => {
        const item = document.createElement("div");
        item.className = "workout-item";

        const title = document.createElement("strong");
        title.textContent = recommendation.title;

        const detail = document.createElement("p");
        detail.textContent = recommendation.detail;

        item.append(title, detail);
        container.appendChild(item);
    });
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

    if (pageId === "nutritionPage") {
        updateNutritionPage();
    }

    if (pageId === "workoutsPage") {
        updateWorkoutPage();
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
    updateDashboard();
    updateNutritionPage();
    updateWorkoutPage();
}

/* =========================================
   BACKUP EXPORT
========================================= */

function exportBackup() {
    const backup = {
        app: "Hunter Fitness System",
        version: 2,
        exportedAt: new Date().toISOString(),
        activeProfileId,
        profiles
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download =
        `hunter-system-backup-${new Date().toISOString().slice(0, 10)}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    document.getElementById("backupStatus").textContent =
        "Backup exported successfully.";

    showToast("Backup exported.");
}

/* =========================================
   BACKUP IMPORT
========================================= */

async function importBackup(event) {
    const file = event.target.files?.[0];

    if (!file) {
        return;
    }

    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        if (
            !backup ||
            !Array.isArray(backup.profiles)
        ) {
            throw new Error("Invalid backup format.");
        }

        const importedProfiles = backup.profiles.filter(profile => {
            return (
                profile &&
                typeof profile.id === "string" &&
                typeof profile.name === "string"
            );
        });

        if (importedProfiles.length === 0) {
            throw new Error("No valid profiles found in backup.");
        }

        /*
         * Restore profiles by ID.
         * Existing profiles with matching IDs are updated.
         * Other profiles on this device are retained.
         */

        for (const profile of importedProfiles) {
            await saveProfile(profile);
        }

        const restored = await loadProfilesFromStorage();

        profiles = restored;

        if (
            backup.activeProfileId &&
            profiles.some(profile => profile.id === backup.activeProfileId)
        ) {
            activeProfileId = backup.activeProfileId;
        } else if (!profiles.some(profile => profile.id === activeProfileId)) {
            activeProfileId = profiles[0]?.id || null;
        }

        await saveActiveProfile();

        refreshApp();

        document.getElementById("backupStatus").textContent =
            `${importedProfiles.length} profile(s) imported successfully.`;

        showToast("Backup restored.");

    } catch (error) {
        console.error("Backup import failed:", error);

        document.getElementById("backupStatus").textContent =
            "Backup could not be imported. Check the JSON file.";

        showToast("Invalid or unreadable backup.");
    } finally {
        event.target.value = "";
    }
}

async function loadProfilesFromStorage() {
    if (storageMode === "indexedDB") {
        return await dbRequest(
            "profiles",
            "readonly",
            store => store.getAll()
        );
    }

    return JSON.parse(
        localStorage.getItem("hunterProfiles") || "[]"
    );
}

/* =========================================
   CLEAR ALL LOCAL DATA
========================================= */

async function clearAllLocalData() {
    const confirmed = window.confirm(
        "This will permanently delete ALL Hunter System profiles and local settings from this browser. Export a backup first. Continue?"
    );

    if (!confirmed) {
        return;
    }

    try {
        if (storageMode === "indexedDB") {
            await dbRequest(
                "profiles",
                "readwrite",
                store => store.clear()
            );

            await dbRequest(
                "settings",
                "readwrite",
                store => store.clear()
            );
        } else {
            localStorage.removeItem("hunterProfiles");
            localStorage.removeItem("hunterActiveProfileId");
        }

        profiles = [];
        activeProfileId = null;

        refreshApp();
        renderProfileList();

        showToast("All local app data cleared.");

    } catch (error) {
        console.error("Clear data failed:", error);
        showToast("Could not clear local data.");
    }
}

/* =========================================
   TOAST NOTIFICATION
========================================= */

function showToast(message) {
    const toast = document.getElementById("toast");

    if (!toast) {
        return;
    }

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
    const status = document.getElementById("storageStatus");

    if (storageMode === "indexedDB") {
        status.textContent = "LOCAL DEVICE";
    } else {
        status.textContent = "LOCAL FALLBACK";
    }
}

/* =========================================
   SERVICE WORKER
========================================= */

async function registerOfflineSupport() {
    if (!("serviceWorker" in navigator)) {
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
   EVENT LISTENERS
========================================= */

function initialiseEventListeners() {
    document.getElementById("profileForm")
        .addEventListener("submit", handleProfileSubmit);

    document.getElementById("manageProfilesBtn")
        .addEventListener("click", openProfilesDialog);

    document.getElementById("settingsProfilesBtn")
        .addEventListener("click", openProfilesDialog);

    document.getElementById("createFirstProfile")
        .addEventListener("click", () => openProfileDialog());

    document.getElementById("addProfileBtn")
        .addEventListener("click", () => {
            document.getElementById("profilesDialog").close();
            openProfileDialog();
        });

    document.getElementById("profileList")
        .addEventListener("click", handleProfileListAction);

    document.getElementById("closeProfileDialog")
        .addEventListener("click", closeProfileDialog);

    document.getElementById("cancelProfileBtn")
        .addEventListener("click", closeProfileDialog);

    document.getElementById("closeProfilesDialog")
        .addEventListener("click", () => {
            document.getElementById("profilesDialog").close();
        });

    document.getElementById("cancelDeleteBtn")
        .addEventListener("click", closeDeleteConfirmation);

    document.getElementById("keepProfileBtn")
        .addEventListener("click", closeDeleteConfirmation);

    document.getElementById("confirmDeleteBtn")
        .addEventListener("click", confirmDeleteProfile);

    document.getElementById("exportBackupBtn")
        .addEventListener("click", exportBackup);

    document.getElementById("importBackupInput")
        .addEventListener("change", importBackup);

    document.getElementById("clearAllDataBtn")
        .addEventListener("click", clearAllLocalData);

    document.querySelectorAll(".bottom-nav button").forEach(button => {
        button.addEventListener("click", () => {
            navigate(button.dataset.page, button);
        });
    });
}

/* =========================================
   START APPLICATION
========================================= */

document.addEventListener("DOMContentLoaded", async () => {
    initialiseEventListeners();

    updateConnectionStatus();

    await initialiseStorage();

    await registerOfflineSupport();
});