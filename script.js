
const STORAGE_KEY = "avio_app_state";

const welcomeScreen = document.getElementById("welcomeScreen");
const dashboardScreen = document.getElementById("dashboardScreen");
const detailsScreen = document.getElementById("detailsScreen");

const locationForm = document.getElementById("locationForm");
const venueGrid = document.getElementById("venueGrid");

let appState = {
  location: null,
  screen: "welcome",
  selectedVenue: null
};

let activeCategory = "All";

const sampleVenues = [
  {
    id: 1,
    name: "Premium Hotel Stay",
    category: "Hotel",
    city: "Silchar",
    description: "A sample hotel listing for comfortable stays and memorable journeys.",
    image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1000"
  },
  {
    id: 2,
    name: "Grand Celebration Space",
    category: "Wedding Venue",
    city: "Silchar",
    description: "A sample wedding venue listing for your special celebrations.",
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1000"
  },
  {
    id: 3,
    name: "Modern Party Space",
    category: "Party Hall",
    city: "Silchar",
    description: "A sample party hall listing for birthdays and special occasions.",
    image: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1000"
  },
  {
    id: 4,
    name: "City Comfort Hotel",
    category: "Hotel",
    city: "Guwahati",
    description: "A sample hotel listing in Guwahati.",
    image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1000"
  },
  {
    id: 5,
    name: "Royal Wedding Space",
    category: "Wedding Venue",
    city: "Guwahati",
    description: "A sample venue listing for wedding celebrations.",
    image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1000"
  },
  {
    id: 6,
    name: "Celebration Hall",
    category: "Party Hall",
    city: "Guwahati",
    description: "A sample celebration hall listing.",
    image: "https://images.unsplash.com/photo-1507504031003-b417219a0fde?w=1000"
  }
];

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);

      if (parsed && typeof parsed === "object") {
        appState = {
          location: parsed.location || null,
          screen: parsed.screen || "welcome",
          selectedVenue: parsed.selectedVenue || null
        };
      }
    }
  } catch (error) {
    console.error("Could not restore AVIO state:", error);
  }
}

function showScreen(screen) {
  appState.screen = screen;
  saveState();

  welcomeScreen.classList.toggle("hidden", screen !== "welcome");
  dashboardScreen.classList.toggle("hidden", screen !== "dashboard");
  detailsScreen.classList.toggle("hidden", screen !== "details");

  if (screen === "dashboard") {
    renderVenues();
  }

  if (screen === "details") {
    renderDetails();
  }

  window.scrollTo({ top: 0, behavior: "instant" });
}

function updateLocationDisplay() {
  if (!appState.location) return;

  const location = appState.location;

  document.getElementById("headerLocation").textContent =
    `${location.city}, ${location.state}`;

  document.getElementById("dashboardLocation").textContent =
    `${location.city}, ${location.state}, ${location.country} — ${location.zip}`;
}

locationForm.addEventListener("submit", event => {
  event.preventDefault();

  const location = {
    city: document.getElementById("city").value.trim(),
    state: document.getElementById("state").value.trim(),
    country: document.getElementById("country").value.trim(),
    zip: document.getElementById("zip").value.trim()
  };

  if (!location.city || !location.state || !location.country || !location.zip) {
    alert("Please complete all location fields.");
    return;
  }

  appState.location = location;
  appState.selectedVenue = null;

  updateLocationDisplay();
  showScreen("dashboard");
});

function renderVenues() {
  if (!appState.location) {
    showScreen("welcome");
    return;
  }

  const search = document.getElementById("venueSearch").value
    .trim()
    .toLowerCase();

  const city = appState.location.city.toLowerCase();

  const filtered = sampleVenues.filter(venue => {
    const categoryMatch =
      activeCategory === "All" || venue.category === activeCategory;

    const searchMatch =
      !search ||
      venue.name.toLowerCase().includes(search) ||
      venue.category.toLowerCase().includes(search) ||
      venue.city.toLowerCase().includes(search);

    const locationMatch = venue.city.toLowerCase() === city;

    return categoryMatch && searchMatch && locationMatch;
  });

  venueGrid.innerHTML = "";

  document.getElementById("resultCount").textContent =
    `${filtered.length} sample places`;

  document.getElementById("emptyState").classList.toggle(
    "hidden",
    filtered.length !== 0
  );

  filtered.forEach(venue => {
    const card = document.createElement("article");
    card.className = "venue-card";

    const photo = document.createElement("div");
    photo.className = "venue-photo";
    photo.style.backgroundImage = `url("${venue.image}")`;

    const tag = document.createElement("span");
    tag.className = "venue-tag";
    tag.textContent = venue.category.toUpperCase();
    photo.appendChild(tag);

    const info = document.createElement("div");
    info.className = "venue-info";

    const place = document.createElement("span");
    place.className = "venue-location";
    place.textContent = venue.city;

    const title = document.createElement("h3");
    title.textContent = venue.name;

    const description = document.createElement("p");
    description.textContent = venue.description;

    const button = document.createElement("button");
    button.textContent = "View Details →";
    button.addEventListener("click", () => {
      appState.selectedVenue = venue.id;
      showScreen("details");
    });

    info.append(place, title, description, button);
    card.append(photo, info);
    venueGrid.appendChild(card);
  });
}

document.getElementById("searchVenues").addEventListener("click", renderVenues);

document.getElementById("venueSearch").addEventListener("keydown", event => {
  if (event.key === "Enter") renderVenues();
});

document.querySelectorAll(".category").forEach(button => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.filter;

    document.querySelectorAll(".category").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderVenues();
  });
});

document.getElementById("changeLocation").addEventListener("click", () => {
  if (appState.location) {
    document.getElementById("city").value = appState.location.city;
    document.getElementById("state").value = appState.location.state;
    document.getElementById("country").value = appState.location.country;
    document.getElementById("zip").value = appState.location.zip;
  }

  showScreen("welcome");
});

function renderDetails() {
  const venue = sampleVenues.find(
    item => item.id === appState.selectedVenue
  );

  if (!venue) {
    showScreen("dashboard");
    return;
  }

  const container = document.getElementById("venueDetails");
  container.innerHTML = "";

  const card = document.createElement("article");
  card.className = "details-card";

  const photo = document.createElement("div");
  photo.className = "details-photo";
  photo.style.backgroundImage = `url("${venue.image}")`;

  const content = document.createElement("div");
  content.className = "details-content";

  const category = document.createElement("span");
  category.className = "eyebrow";
  category.textContent = venue.category.toUpperCase();

  const title = document.createElement("h1");
  title.textContent = venue.name;

  const location = document.createElement("p");
  location.textContent =
    `${venue.city}, ${appState.location.state}, ${appState.location.country}`;

  const description = document.createElement("p");
  description.textContent = venue.description;

  const disclaimer = document.createElement("div");
  disclaimer.className = "demo-disclaimer";
  disclaimer.textContent =
    "Demo listing only. This is not a verified property and bookings are not available yet.";

  const button = document.createElement("button");
  button.className = "primary-button";
  button.textContent = "Booking feature coming soon";

  content.append(category, title, location, description, disclaimer, button);
  card.append(photo, content);
  container.appendChild(card);
}

document.getElementById("backToDashboard").addEventListener("click", () => {
  showScreen("dashboard");
});

function startApp() {
  loadState();

  if (appState.location) {
    updateLocationDisplay();

    if (appState.screen === "details" && appState.selectedVenue) {
      showScreen("details");
    } else if (appState.screen === "dashboard" || appState.screen === "details") {
      showScreen("dashboard");
    } else {
      showScreen("welcome");
    }
  } else {
    showScreen("welcome");
  }
}

startApp();
