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
      console.log("🔥 Candidates received:", candidates);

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

  if (candidates.length === 0) {
    candidateGrid.innerHTML = `
      <p style="text-align:center;color:white;font-size:1.2rem;">
        Chưa có ứng viên nào trong danh mục này.
      </p>`;
    return;
  }

  const top3 = candidates.slice(0, 3);
  const remaining = candidates.slice(3);

  if (top3.length) {
    podiumContainer.style.display = "flex";
    top3.forEach((c, i) => {
      podiumContainer.innerHTML += renderCandidateCard(
        c,
        i + 1,
        hasVoted,
        true
      );
    });
  }

  remaining.forEach((c, i) => {
    candidateGrid.innerHTML += renderCandidateCard(c, i + 4, hasVoted, false);
  });
}

function renderCandidateCard(candidate, rank, hasVoted, isPodium) {
  const cardClass = isPodium ? `podium-card rank-${rank}` : "candidate-card";

  return `
    <div class="${cardClass}">
      ${renderRankingBadge(rank)}

      <div class="candidate-image-wrapper">
        <img
          class="candidate-image"
          src="${candidate.image}"
          alt="${candidate.name}"
          onerror="this.src='/public/images/avatar-missing.png'"
        />
      </div>

      ${renderStats(candidate, rank)}

      <h3 class="candidate-name">${candidate.name}</h3>

      <div class="vote-action">
  <button
    class="vote-button"
    onclick="vote('${candidate.id}')"
    ${hasVoted ? "disabled" : ""}
  >
    ${hasVoted ? "Đã bình chọn" : "VOTE"}
  </button>

  <img
    class="rank-icon"
    src="/public/assets/img/rank-${rank}.png"
    alt="Rank ${rank}"
  />
</div>

    </div>
  `;
}

function renderRankingBadge(rank) {
  return `
    <div class="ranking-badge">
      <div class="ranking-number">${rank}</div>
      <div class="ranking-label">Hạng</div>
    </div>`;
}

function renderStats(candidate, rank) {
  return `
    <div class="candidate-stats">
      <div class="stat-item">
        <span class="stat-label">Hạng:</span>
        <span>${rank}</span>
      </div>
      <div class="stat-item">
        <span>❤️</span>
        <span>${candidate.votes || 0}</span>
      </div>
    </div>`;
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

    if (hasVoted) {
      showVoteModal();
      return;
    }

    await CandidatesService.vote(candidateId);
    await VotesService.recordVote(currentCategory, candidateId, fingerprint);

    markDeviceAsVoted(currentCategory);
    showVoteModal();
  } catch (error) {
    console.error("❌ Vote error:", error);
    alert("Có lỗi xảy ra khi bình chọn.");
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
