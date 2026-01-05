import { CATEGORIES } from "../src/config/firebase.js";
import {
  generateDeviceFingerprint,
  getDeviceFingerprintForCategory,
  hasVotedFromDevice,
  markDeviceAsVoted,
} from "../src/utils/fingerprint.js";

import {
  CandidatesService,
  VotesService,
} from "../src/utils/firebase-service.js";

/* =========================
   STATE
========================= */
let currentCategory = null;
let deviceFingerprint = null;
let unsubscribe = null;

/* =========================
   INIT
========================= */
async function init() {
  deviceFingerprint = await generateDeviceFingerprint();
  console.log("✅ Device fingerprint generated");

  renderCategories();

  const urlParams = new URLSearchParams(window.location.search);
  const categoryParam = urlParams.get("category");

  selectCategory(categoryParam || CATEGORIES[0].id);
}

/* =========================
   CATEGORY
========================= */
function renderCategories() {
  const container = document.getElementById("categoryButtons");

  container.innerHTML = CATEGORIES.map(
    (cat) => `
      <button
        class="category-button ${currentCategory === cat.id ? "active" : ""}"
        onclick="selectCategory('${cat.id}')"
      >
        ${cat.emoji} ${cat.name}
      </button>
    `
  ).join("");
}

window.selectCategory = function (categoryId) {
  currentCategory = categoryId;

  const url = new URL(window.location);
  url.searchParams.set("category", categoryId);
  window.history.pushState({}, "", url);

  renderCategories();
  loadCandidates();
};

/* =========================
   LOAD CANDIDATES
========================= */
async function loadCandidates() {
  const loadingState = document.getElementById("loadingState");
  const podiumContainer = document.getElementById("podiumContainer");
  const candidateGrid = document.getElementById("candidateGrid");

  loadingState.style.display = "block";
  podiumContainer.style.display = "none";
  candidateGrid.innerHTML = "";

  if (unsubscribe) unsubscribe();

  unsubscribe = CandidatesService.subscribeToCategory(
    currentCategory,
    async (candidates) => {
      loadingState.style.display = "none";

      const fingerprint = await getDeviceFingerprintForCategory(
        currentCategory
      );

      const hasVoted =
        hasVotedFromDevice(currentCategory) ||
        (await VotesService.hasVoted(currentCategory, fingerprint));

      const sorted = [...candidates].sort((a, b) => b.votes - a.votes);
      renderCandidates(sorted, hasVoted);
    }
  );
}

/* =========================
   RENDER
========================= */
function renderCandidates(candidates, hasVoted) {
  const podiumContainer = document.getElementById("podiumContainer");
  const candidateGrid = document.getElementById("candidateGrid");

  podiumContainer.innerHTML = "";
  candidateGrid.innerHTML = "";

  if (!candidates.length) {
    candidateGrid.innerHTML = `
      <p style="text-align:center;color:white;">
        Chưa có ứng viên nào
      </p>`;
    return;
  }

  const top3 = candidates.slice(0, 3);
  const rest = candidates.slice(3);

  podiumContainer.style.display = "flex";

  top3.forEach((c, i) => {
    podiumContainer.innerHTML += renderCandidateCard(c, i + 1, hasVoted, true);
  });

  rest.forEach((c, i) => {
    candidateGrid.innerHTML += renderCandidateCard(c, i + 4, hasVoted, false);
  });
}

function renderCandidateCard(candidate, rank, hasVoted, isPodium) {
  const cardClass = isPodium ? `podium-card rank-${rank}` : "candidate-card";

  return `
    <div class="${cardClass}">
      <div class="candidate-image-wrapper">
        <img
          class="candidate-image"
          src="${candidate.image}"
          alt="${candidate.name}"
        />
      </div>

      <div class="candidate-stats">
      <div class="stat-item">
          "Tổng số votes:"}
        </div>
        <div class="stat-item">
          ❤️ ${candidate.votes || 0}
        </div>
      </div>

      <h3 class="candidate-name">${candidate.name}</h3>

      <div class="vote-action">
        <button
          class="vote-button"
          onclick="vote('${candidate.id}')"
          ${hasVoted ? "disabled" : ""}
        >
          ${hasVoted ? "Đã bình chọn" : "VOTE"}
        </button>

        ${
          rank <= 3
            ? `<img class="rank-icon" src="/public/assets/img/rank-${rank}.png" />`
            : ""
        }
      </div>
    </div>
  `;
}

/* =========================
   VOTE
========================= */
window.vote = async function (candidateId) {
  try {
    const fingerprint = await getDeviceFingerprintForCategory(currentCategory);

    const hasVoted =
      hasVotedFromDevice(currentCategory) ||
      (await VotesService.hasVoted(currentCategory, fingerprint));

    if (hasVoted) return;

    await CandidatesService.vote(candidateId);
    await VotesService.recordVote(currentCategory, candidateId, fingerprint);

    markDeviceAsVoted(currentCategory);

    loadCandidates();
    showVoteModal();
  } catch (e) {
    console.error("Vote error", e);
    alert("Có lỗi khi bình chọn");
  }
};

/* =========================
   MODAL
========================= */
function showVoteModal() {
  document.getElementById("voteModal").style.display = "flex";
}

window.closeModal = function () {
  document.getElementById("voteModal").style.display = "none";
};

/* =========================
   START
========================= */
init();
