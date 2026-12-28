
// ==================================
// APP STATE
// ==================================

let activeProfile = "Pinku";

const profiles = {
  Pinku: {
    proteinTarget: 130
  },
  Dona: {
    proteinTarget: 60
  }
};

// ==================================
// PAGE NAVIGATION
// ==================================

function navigate(pageId, button) {
  // Hide all pages
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  // Show selected page
  const selectedPage = document.getElementById(pageId);

  if (selectedPage) {
    selectedPage.classList.add("active");
  }

  // Update navigation buttons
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
  activeProfile = activeProfile === "Pinku" ? "Dona" : "Pinku";

  updateProfileDisplay();
}

function updateProfileDisplay() {
  const profileButton = document.getElementById("profile-switch");

  if (profileButton) {
    profileButton.textContent = activeProfile;
  }
    console.log("Active profile:", activeProfile);
    console.log("Protein target:", profiles[activeProfile].proteinTarget);
}

  const profileName = document.getElementById("active-profile-name");

  if (profileName) {
    profileName.textContent = activeProfile;
  }

  console.log("Active profile:", activeProfile);
  console.log("Protein target:", profiles[activeProfile].proteinTarget);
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
