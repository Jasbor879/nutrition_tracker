
// ==================================
// APP STATE
// ==================================

let activeProfile = "Pinku";

const profiles = {
  Pinku: {
    name: "YOUR_FIRST_NAME",
    proteinTarget: 130
  },

  Dona: {
    name: "YOUR_SECOND_NAME",
    proteinTarget: 60
  }
};

// ==================================
// PAGE NAVIGATION
// ==================================

function navigate(pageId, button) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const selectedPage = document.getElementById(pageId);

  if (selectedPage) {
    selectedPage.classList.add("active");
  }

  document.querySelectorAll(".bottom-nav button").forEach(navButton => {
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
// PROFILE SWITCHING
// ==================================

function switchProfile() {
  activeProfile =
    activeProfile === "Pinku" ? "Dona" : "Pinku";

  updateProfileDisplay();
}

function updateProfileDisplay() {
  const currentProfile = profiles[activeProfile];

  const profileButton = document.getElementById("profile-switch");

  if (profileButton) {
    profileButton.textContent = currentProfile.name;
  }

  const profileName = document.getElementById("active-profile-name");

  if (profileName) {
    profileName.textContent = currentProfile.name;
  }

  console.log("Active profile:", currentProfile.name);
  console.log("Protein target:", currentProfile.proteinTarget);
}

// ==================================
// TEMPORARY MESSAGE
// ==================================

function showMessage(message) {
  alert(message);
}

// ==================================
// INITIALISE APP
// ==================================

document.addEventListener("DOMContentLoaded", () => {
  updateProfileDisplay();
});
