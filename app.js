
// ==================================
// APPLICATION STORAGE
// ==================================

const PROFILE_STORAGE_KEY = "fitnessProfiles";
const ACTIVE_PROFILE_KEY = "activeProfileId";

let profiles = loadProfiles();

let activeProfileId =
    localStorage.getItem(ACTIVE_PROFILE_KEY) || null;


// ==================================
// LOAD AND SAVE PROFILES
// ==================================

function loadProfiles() {

    try {

        const saved = localStorage.getItem(PROFILE_STORAGE_KEY);

        if (!saved) {
            return [];
        }

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed) ? parsed : [];

    } catch (error) {

        console.error("Could not load profiles:", error);

        return [];

    }

}


function saveProfiles() {

    localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(profiles)
    );

}


function saveActiveProfile() {

    if (activeProfileId) {

        localStorage.setItem(
            ACTIVE_PROFILE_KEY,
            activeProfileId
        );

    }

}


// ==================================
// GET ACTIVE PROFILE
// ==================================

function getActiveProfile() {

    return profiles.find(
        profile => profile.id === activeProfileId
    ) || null;

}


// ==================================
// CREATE PROFILE
// ==================================

function createProfile(event) {

    event.preventDefault();

    const name =
        document.getElementById("profile-name").value.trim();

    const protein =
        Number(document.getElementById("profile-protein").value);

    const calories =
        Number(document.getElementById("profile-calories").value);

    const goal =
        document.getElementById("profile-goal").value;


    if (!name || protein <= 0 || calories <= 0) {

        alert("Please enter valid profile details.");

        return;

    }


    const newProfile = {

        id: crypto.randomUUID(),

        name: name,

        proteinTarget: protein,

        calorieTarget: calories,

        goal: goal

    };


    profiles.push(newProfile);

    saveProfiles();


    activeProfileId = newProfile.id;

    saveActiveProfile();


    document.getElementById("profile-form").reset();

    document.getElementById("profile-protein").value = 130;

    document.getElementById("profile-calories").value = 2000;


    refreshApp();

    alert("Profile created successfully.");

}


// ==================================
// SWITCH PROFILE
// ==================================

function switchProfile(event) {

    activeProfileId = event.target.value || null;

    saveActiveProfile();

    refreshApp();

}


// ==================================
// UPDATE PROFILE
// ==================================

function editProfile(event) {

    event.preventDefault();

    const profile = getActiveProfile();

    if (!profile) {

        alert("Please select a profile first.");

        return;

    }


    const name =
        document.getElementById("edit-name").value.trim();

    const protein =
        Number(document.getElementById("edit-protein").value);

    const calories =
        Number(document.getElementById("edit-calories").value);

    const goal =
        document.getElementById("edit-goal").value;


    if (!name || protein <= 0 || calories <= 0) {

        alert("Please enter valid details.");

        return;

    }


    profile.name = name;

    profile.proteinTarget = protein;

    profile.calorieTarget = calories;

    profile.goal = goal;


    saveProfiles();

    refreshApp();

    alert("Profile updated successfully.");

}


// ==================================
// UPDATE PROFILE SELECTOR
// ==================================

function updateProfileSelector() {

    const selector =
        document.getElementById("profile-switch");

    selector.innerHTML = "";

    if (profiles.length === 0) {

        const option = document.createElement("option");

        option.value = "";

        option.textContent = "Create Profile";

        selector.appendChild(option);

        return;

    }


    profiles.forEach(profile => {

        const option = document.createElement("option");

        option.value = profile.id;

        option.textContent = profile.name;

        selector.appendChild(option);

    });


    if (getActiveProfile()) {

        selector.value = activeProfileId;

    } else {

        activeProfileId = profiles[0].id;

        selector.value = activeProfileId;

        saveActiveProfile();

    }

}


// ==================================
// UPDATE DASHBOARD
// ==================================

function updateDashboard() {

    const profile = getActiveProfile();

    const welcome = document.getElementById("welcome-message");

    const content = document.getElementById("dashboard-content");


    if (!profile) {

        welcome.hidden = false;

        content.hidden = true;

        welcome.innerHTML = `
            <h3>Welcome</h3>
            <p>
                No profile found. Open Settings
                to create your first profile.
            </p>
        `;

        return;

    }


    welcome.hidden = true;

    content.hidden = false;


    document.getElementById("protein-target").textContent =
        profile.proteinTarget + " g";


    document.getElementById("calorie-target").textContent =
        profile.calorieTarget + " kcal";


    document.getElementById("dashboard-status").textContent =
        "Your current goal: " +
        profile.goal.replaceAll("-", " ");

}


// ==================================
// UPDATE EDIT PROFILE FORM
// ==================================

function updateEditForm() {

    const profile = getActiveProfile();

    const form = document.getElementById("edit-profile-form");


    if (!profile) {

        form.reset();

        form.querySelectorAll("input, select, button")
            .forEach(element => {
                element.disabled = true;
            });

        return;

    }


    form.querySelectorAll("input, select, button")
        .forEach(element => {
            element.disabled = false;
        });


    document.getElementById("edit-name").value =
        profile.name;

    document.getElementById("edit-protein").value =
        profile.proteinTarget;

    document.getElementById("edit-calories").value =
        profile.calorieTarget;

    document.getElementById("edit-goal").value =
        profile.goal;

}


// ==================================
// PAGE NAVIGATION
// ==================================

function navigate(pageId, button) {

    document.querySelectorAll(".page").forEach(page => {

        page.classList.remove("active");

    });


    const selectedPage =
        document.getElementById(pageId);

    if (selectedPage) {

        selectedPage.classList.add("active");

    }


    document.querySelectorAll(".bottom-nav button")
        .forEach(navButton => {

            navButton.classList.remove("active");

        });


    if (button) {

        button.classList.add("active");

    }


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


// ==================================
// REFRESH APPLICATION
// ==================================

function refreshApp() {

    updateProfileSelector();

    updateDashboard();

    updateEditForm();

}


// ==================================
// INITIALISE APPLICATION
// ==================================

document.addEventListener("DOMContentLoaded", () => {


    // Profile creation

    document.getElementById("profile-form")
        .addEventListener("submit", createProfile);


    // Profile editing

    document.getElementById("edit-profile-form")
        .addEventListener("submit", editProfile);


    // Profile switching

    document.getElementById("profile-switch")
        .addEventListener("change", switchProfile);


    // Navigation

    document.querySelectorAll(".bottom-nav button")
        .forEach(button => {

            button.addEventListener("click", () => {

                navigate(button.dataset.page, button);

            });

        });


    // Load existing application data

    refreshApp();

});
