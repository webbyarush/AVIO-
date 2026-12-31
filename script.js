const locationInput = document.getElementById("locationInput");
const categoryInput = document.getElementById("categoryInput");
const searchButton = document.getElementById("searchButton");
const venueCards = document.querySelectorAll(".venue-card");
const resultCount = document.getElementById("resultCount");

function filterVenues() {
  const location = locationInput.value.trim().toLowerCase();
  const category = categoryInput.value;

  let visible = 0;

  venueCards.forEach(card => {
    const cardLocation = card.dataset.location.toLowerCase();
    const cardCategory = card.dataset.category;

    const locationMatch = !location || cardLocation.includes(location);
    const categoryMatch = category === "all" || cardCategory === category;

    const show = locationMatch && categoryMatch;

    card.style.display = show ? "" : "none";

    if (show) visible++;
  });

  resultCount.textContent = `${visible} places`;

  document.getElementById("explore").scrollIntoView({
    behavior: "smooth"
  });
}

searchButton.addEventListener("click", filterVenues);

categoryInput.addEventListener("change", filterVenues);

document.querySelectorAll(".category-card").forEach(button => {
  button.addEventListener("click", () => {
    categoryInput.value = button.dataset.category;
    filterVenues();
  });
});

const modal = document.getElementById("bookingModal");
const modalTitle = document.getElementById("modalTitle");

document.querySelectorAll(".venue-button").forEach(button => {
  button.addEventListener("click", () => {
    modalTitle.textContent = button.dataset.name;
    modal.classList.add("show");
  });
});

function closeModal() {
  modal.classList.remove("show");
}

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("modalOkay").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});
