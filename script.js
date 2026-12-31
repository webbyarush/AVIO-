
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  getIdTokenResult
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBAIQYOoVpe7wuImKF_2SW-eisJtEzcIiQ",
  authDomain: "avio-bc964.firebaseapp.com",
  projectId: "avio-bc964",
  storageBucket: "avio-bc964.firebasestorage.app",
  messagingSenderId: "707367006392",
  appId: "1:707367006392:web:6037a78ba0a05b337dc44d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const $ = id => document.getElementById(id);

const screens = [
  "welcomeScreen", "dashboardScreen", "detailsScreen",
  "ownerAuthScreen", "ownerDashboardScreen",
  "adminAuthScreen", "adminDashboardScreen"
];

let currentScreen = "welcomeScreen";
let selectedLocation = JSON.parse(localStorage.getItem("avioLocation") || "null");
let currentFilter = "All";
let venues = [];
let selectedVenue = null;
let authMode = "login";
let currentUser = null;
let isAdmin = false;
let ownerVenueCache = [];

function showScreen(id, save = true) {
  currentScreen = id;
  screens.forEach(screen => $(screen).classList.toggle("hidden", screen !== id));
  if (save && id !== "ownerAuthScreen" && id !== "adminAuthScreen") {
    localStorage.setItem("avioScreen", id);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clean(value) {
  return String(value || "").trim();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#039;"
  })[char]);
}

function showMessage(id, message, error = false) {
  $(id).textContent = message;
  $(id).style.color = error ? "#ff6477" : "#62c4ff";
}

function locationMatches(venue) {
  return selectedLocation &&
    clean(venue.city).toLowerCase() === selectedLocation.city.toLowerCase();
}

function saveLocation(location) {
  selectedLocation = location;
  localStorage.setItem("avioLocation", JSON.stringify(location));
  $("headerLocation").textContent = location.city + ", " + location.state;
  $("dashboardLocation").textContent =
    `${location.city}, ${location.state}, ${location.country} · ${location.zip}`;
}

function showPublicHome() {
  if (selectedLocation) {
    saveLocation(selectedLocation);
    showScreen("dashboardScreen");
    loadPublicVenues();
  } else {
    showScreen("welcomeScreen");
  }
}

$("locationForm").addEventListener("submit", event => {
  event.preventDefault();

  const location = {
    city: clean($("city").value),
    state: clean($("state").value),
    country: clean($("country").value),
    zip: clean($("zip").value)
  };

  if (!Object.values(location).every(Boolean)) return;

  saveLocation(location);
  showScreen("dashboardScreen");
  loadPublicVenues();
});

$("changeLocation").addEventListener("click", () => {
  showScreen("welcomeScreen");
  if (selectedLocation) {
    $("city").value = selectedLocation.city;
    $("state").value = selectedLocation.state;
    $("country").value = selectedLocation.country;
    $("zip").value = selectedLocation.zip;
  }
});

function ownerContact() {
  window.location.href = "tel:7099847330";
}

$("listPropertyButton").addEventListener("click", ownerContact);
$("ownerBannerButton").addEventListener("click", ownerContact);

async function loadPublicVenues() {
  const grid = $("venueGrid");
  grid.innerHTML = '<p class="muted">Loading places…</p>';

  try {
    const q = query(
      collection(db, "venues"),
      where("status", "==", "approved")
    );

    const snapshot = await getDocs(q);
    venues = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    renderVenues();
  } catch (error) {
    console.error(error);
    grid.innerHTML = '<p class="muted">Unable to load places. Please try again later.</p>';
  }
}

function renderVenues() {
  const search = clean($("venueSearch").value).toLowerCase();

  const filtered = venues.filter(venue => {
    const cityMatch = locationMatches(venue);
    const categoryMatch = currentFilter === "All" || venue.category === currentFilter;
    const textMatch = [
      venue.name, venue.category, venue.city, venue.address
    ].some(value => clean(value).toLowerCase().includes(search));

    return cityMatch && categoryMatch && textMatch;
  });

  $("resultCount").textContent = `${filtered.length} places`;
  $("emptyState").classList.toggle("hidden", filtered.length > 0);

  $("venueGrid").innerHTML = filtered.map(venue => `
    <article class="venue-card" data-id="${escapeHTML(venue.id)}" tabindex="0">
      <img src="${escapeHTML(venue.imageUrl)}" alt="${escapeHTML(venue.name)}" loading="lazy">
      <div class="venue-card-body">
        <span class="type-tag">${escapeHTML(venue.category)}</span>
        <h3>${escapeHTML(venue.name)}</h3>
        <p>⌖ ${escapeHTML(venue.city)}, ${escapeHTML(venue.state)}</p>
        <p>${escapeHTML(venue.address)}</p>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".venue-card").forEach(card => {
    const open = () => openVenue(card.dataset.id);
    card.addEventListener("click", open);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter") open();
    });
  });
}

document.querySelectorAll(".category").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".category").forEach(item =>
      item.classList.toggle("active", item === button)
    );
    renderVenues();
  });
});

$("venueSearch").addEventListener("input", renderVenues);
$("searchVenues").addEventListener("click", renderVenues);

async function openVenue(id) {
  selectedVenue = venues.find(venue => venue.id === id);
  if (!selectedVenue) return;

  const venue = selectedVenue;

  $("venueDetails").innerHTML = `
    <img class="details-image" src="${escapeHTML(venue.imageUrl)}" alt="${escapeHTML(venue.name)}">
    <div class="details-content">
      <span class="type-tag">${escapeHTML(venue.category)}</span>
      <h1>${escapeHTML(venue.name)}</h1>
      <div class="details-meta">
        <span>⌖ ${escapeHTML(venue.city)}, ${escapeHTML(venue.state)}</span>
        <span>PIN: ${escapeHTML(venue.zip)}</span>
      </div>
      <p>${escapeHTML(venue.address)}</p>
      <p>${escapeHTML(venue.description)}</p>
      <div class="booking-card">
        <h2>Interested in this place?</h2>
        <p>Send an enquiry directly. No customer account required.</p>
        <form id="bookingForm">
          <div class="field">
            <label for="customerName">YOUR NAME</label>
            <input id="customerName" required maxlength="80">
          </div>
          <div class="field">
            <label for="customerPhone">PHONE NUMBER</label>
            <input id="customerPhone" required maxlength="15" inputmode="tel">
          </div>
          <div class="field">
            <label for="bookingDate">PREFERRED DATE</label>
            <input id="bookingDate" type="date" required>
          </div>
          <div class="field">
            <label for="bookingMessage">MESSAGE (OPTIONAL)</label>
            <textarea id="bookingMessage" rows="3" maxlength="500"></textarea>
          </div>
          <button class="primary-button full-button" type="submit">Send enquiry</button>
          <p id="bookingMessageStatus" class="status-message" role="status"></p>
        </form>
      </div>
    </div>
  `;

  $("bookingForm").addEventListener("submit", submitBooking);
  showScreen("detailsScreen");
}

$("backToDashboard").addEventListener("click", () => showScreen("dashboardScreen"));

async function submitBooking(event) {
  event.preventDefault();
  const venue = selectedVenue;
  if (!venue) return;

  const customerName = clean($("customerName").value);
  const customerPhone = clean($("customerPhone").value);
  const bookingDate = $("bookingDate").value;
  const message = clean($("bookingMessage").value);

  if (!customerName || !customerPhone || !bookingDate) return;

  try {
    await addDoc(collection(db, "bookings"), {
      venueId: venue.id,
      venueName: venue.name,
      ownerId: venue.ownerId,
      customerName,
      customerPhone,
      bookingDate,
      message,
      status: "pending",
      createdAt: serverTimestamp()
    });

    showMessage("bookingMessageStatus", "Enquiry submitted successfully. The venue owner can contact you.");
    $("bookingForm").reset();
  } catch (error) {
    console.error(error);
    showMessage("bookingMessageStatus", "Could not submit enquiry. Please try again.", true);
  }
}

function setAuthMode(mode) {
  authMode = mode;
  $("authHeading").textContent = mode === "login" ? "Owner login" : "Create owner account";
  $("ownerName").classList.toggle("hidden", mode === "login");
  $("ownerName").required = mode === "signup";
  $("ownerPassword").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("ownerAuthSubmit").textContent = mode === "login" ? "Login" : "Create account";
  $("showOwnerLogin").classList.toggle("active", mode === "login");
  $("showOwnerSignup").classList.toggle("active", mode === "signup");
  showMessage("authMessage", "");
}

$("ownerLoginButton").addEventListener("click", () => {
  setAuthMode("login");
  showScreen("ownerAuthScreen", false);
});

$("ownerPortalButton").addEventListener("click", async () => {
  if (currentUser) await showOwnerDashboard();
});

$("showOwnerLogin").addEventListener("click", () => setAuthMode("login"));
$("showOwnerSignup").addEventListener("click", () => setAuthMode("signup"));
$("authBack").addEventListener("click", showPublicHome);

$("ownerAuthForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = clean($("ownerEmail").value);
  const password = $("ownerPassword").value;

  try {
    if (authMode === "signup") {
      const name = clean($("ownerName").value);
      const result = await createUserWithEmailAndPassword(auth, email, password);

      await addDoc(collection(db, "users"), {
        uid: result.user.uid,
        name,
        email,
        role: "owner",
        createdAt: serverTimestamp()
      });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  } catch (error) {
    console.error(error);
    showMessage("authMessage", error.message, true);
  }
});

async function showOwnerDashboard() {
  if (!currentUser || isAdmin) return;
  $("ownerEmailLabel").textContent = currentUser.email || "";
  showScreen("ownerDashboardScreen");
  await Promise.all([loadOwnerVenues(), loadOwnerBookings()]);
}

async function loadOwnerVenues() {
  const container = $("ownerVenues");
  container.textContent = "Loading…";

  try {
    const q = query(collection(db, "venues"), where("ownerId", "==", currentUser.uid));
    const snapshot = await getDocs(q);
    ownerVenueCache = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));

    container.innerHTML = ownerVenueCache.length ? ownerVenueCache.map(venue => `
      <div class="data-item">
        <div>
          <strong>${escapeHTML(venue.name)}</strong>
          <p>${escapeHTML(venue.city)} · ${escapeHTML(venue.status)}</p>
        </div>
        <div class="data-actions">
          <button class="small-button danger" data-delete-venue="${escapeHTML(venue.id)}">Delete</button>
        </div>
      </div>
    `).join("") : '<p class="muted">No properties added yet.</p>';

    container.querySelectorAll("[data-delete-venue]").forEach(button => {
      button.addEventListener("click", () => deleteOwnerVenue(button.dataset.deleteVenue));
    });
  } catch (error) {
    console.error(error);
    container.textContent = "Unable to load properties.";
  }
}

async function deleteOwnerVenue(id) {
  if (!confirm("Delete this property listing?")) return;

  const venue = ownerVenueCache.find(item => item.id === id);
  if (!venue || venue.ownerId !== currentUser.uid) return;

  try {
    await deleteDoc(doc(db, "venues", id));
    await loadOwnerVenues();
    await loadPublicVenues();
  } catch (error) {
    console.error(error);
    alert("Unable to delete this listing.");
  }
}

$("venueForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser || isAdmin) return;

  const file = $("venueImage").files[0];
  if (!file || !file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
    showMessage("venueFormMessage", "Select a valid image under 5 MB.", true);
    return;
  }

  const submit = $("venueForm").querySelector('button[type="submit"]');
  submit.disabled = true;

  try {
    const venueRef = doc(collection(db, "venues"));
    const imageRef = ref(storage, `venues/${currentUser.uid}/${venueRef.id}`);
    await uploadBytes(imageRef, file, { contentType: file.type });
    const imageUrl = await getDownloadURL(imageRef);

    await addDoc(collection(db, "venues"), {
      name: clean($("venueName").value),
      category: $("venueCategory").value,
      phone: clean($("venuePhone").value),
      city: clean($("venueCity").value),
      state: clean($("venueState").value),
      zip: clean($("venuePin").value),
      address: clean($("venueAddress").value),
      description: clean($("venueDescription").value),
      imageUrl,
      imagePath: imageRef.fullPath,
      ownerId: currentUser.uid,
      status: "pending",
      createdAt: serverTimestamp()
    });

    $("venueForm").reset();
    showMessage("venueFormMessage", "Property submitted for admin review.");
    await loadOwnerVenues();
  } catch (error) {
    console.error(error);
    showMessage("venueFormMessage", "Unable to submit property: " + error.message, true);
  } finally {
    submit.disabled = false;
  }
});

async function loadOwnerBookings() {
  const container = $("ownerBookings");
  container.textContent = "Loading…";

  try {
    const q = query(collection(db, "bookings"), where("ownerId", "==", currentUser.uid));
    const snapshot = await getDocs(q);
    const bookings = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));

    container.innerHTML = bookings.length ? bookings.map(booking => `
      <div class="data-item">
        <div>
          <strong>${escapeHTML(booking.customerName)}</strong>
          <p>${escapeHTML(booking.venueName)} · ${escapeHTML(booking.bookingDate)}</p>
          <p>${escapeHTML(booking.customerPhone)} · ${escapeHTML(booking.status)}</p>
          <p>${escapeHTML(booking.message || "")}</p>
        </div>
        <div class="data-actions">
          <button class="small-button success" data-booking-status="${escapeHTML(booking.id)}" data-status="contacted">Mark contacted</button>
        </div>
      </div>
    `).join("") : '<p class="muted">No enquiries yet.</p>';

    container.querySelectorAll("[data-booking-status]").forEach(button => {
      button.addEventListener("click", async () => {
        try {
          await updateDoc(doc(db, "bookings", button.dataset.bookingStatus), {
            status: button.dataset.status
          });
          await loadOwnerBookings();
        } catch (error) {
          alert(error.message);
        }
      });
    });
  } catch (error) {
    console.error(error);
    container.textContent = "Unable to load enquiries.";
  }
}

$("ownerLogout").addEventListener("click", () => signOut(auth));

$("adminLoginButton").addEventListener("click", () => {
  showScreen("adminAuthScreen", false);
});

$("adminAuthBack").addEventListener("click", showPublicHome);

$("adminAuthForm").addEventListener("submit", async event => {
  event.preventDefault();

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      clean($("adminEmail").value),
      $("adminPassword").value
    );

    const token = await getIdTokenResult(result.user, true);

    if (token.claims.admin !== true) {
      await signOut(auth);
      showMessage("adminAuthMessage", "This account is not authorised as an AVIO admin.", true);
      return;
    }

    isAdmin = true;
    await showAdminDashboard();
  } catch (error) {
    console.error(error);
    showMessage("adminAuthMessage", "Admin login failed. Check your credentials and permissions.", true);
  }
});

async function showAdminDashboard() {
  if (!currentUser || !isAdmin) return;
  showScreen("adminDashboardScreen");
  await Promise.all([loadAdminPendingVenues(), loadAdminBookings()]);
}

async function loadAdminPendingVenues() {
  const container = $("adminPendingVenues");
  container.textContent = "Loading…";

  try {
    const q = query(collection(db, "venues"), where("status", "==", "pending"));
    const snapshot = await getDocs(q);
    const pending = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));

    container.innerHTML = pending.length ? pending.map(venue => `
      <div class="data-item">
        <div>
          <strong>${escapeHTML(venue.name)}</strong>
          <p>${escapeHTML(venue.category)} · ${escapeHTML(venue.city)}</p>
          <p>${escapeHTML(venue.address)}</p>
        </div>
        <div class="data-actions">
          <button class="small-button success" data-approve="${escapeHTML(venue.id)}">Approve</button>
          <button class="small-button danger" data-reject="${escapeHTML(venue.id)}">Reject</button>
        </div>
      </div>
    `).join("") : '<p class="muted">No pending listings.</p>';

    container.querySelectorAll("[data-approve]").forEach(button => {
      button.addEventListener("click", () => moderateVenue(button.dataset.approve, "approved"));
    });
    container.querySelectorAll("[data-reject]").forEach(button => {
      button.addEventListener("click", () => moderateVenue(button.dataset.reject, "rejected"));
    });
  } catch (error) {
    console.error(error);
    container.textContent = "Unable to load pending venues.";
  }
}

async function moderateVenue(id, status) {
  try {
    await updateDoc(doc(db, "venues", id), { status });
    await loadAdminPendingVenues();
  } catch (error) {
    alert(error.message);
  }
}

async function loadAdminBookings() {
  const container = $("adminBookings");
  container.textContent = "Loading…";

  try {
    const snapshot = await getDocs(collection(db, "bookings"));
    const bookings = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));

    container.innerHTML = bookings.length ? bookings.map(booking => `
      <div class="data-item">
        <div>
          <strong>${escapeHTML(booking.customerName)}</strong>
          <p>${escapeHTML(booking.venueName)} · ${escapeHTML(booking.bookingDate)}</p>
          <p>${escapeHTML(booking.customerPhone)} · ${escapeHTML(booking.status)}</p>
        </div>
        <span class="type-tag">${escapeHTML(booking.status)}</span>
      </div>
    `).join("") : '<p class="muted">No booking enquiries.</p>';
  } catch (error) {
    console.error(error);
    container.textContent = "Unable to load booking enquiries.";
  }
}

$("adminLogout").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async user => {
  currentUser = user;
  isAdmin = false;

  $("ownerLoginButton").classList.toggle("hidden", !!user);
  $("ownerPortalButton").classList.toggle("hidden", !user);

  if (!user) {
    if (currentScreen === "ownerDashboardScreen" || currentScreen === "adminDashboardScreen") {
      showPublicHome();
    }
    return;
  }

  try {
    const token = await getIdTokenResult(user, true);
    isAdmin = token.claims.admin === true;

    if (currentScree
