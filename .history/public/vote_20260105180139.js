import { CATEGORIES } from "../src/config/firebase.js";
import {
  generateDeviceFingerprint,
  getDeviceFingerprintForCategory,
  hasVotedThisWeek,
  markVotedThisWeek,
} from "../src/utils/fingerprint.js";
import {
  CandidatesService,
  VotesService,
} from "../src/utils/firebase-service.js";

/* =========================
   STATE
========================= */
let currentCategory = null;
let unsubscribe = null;

/* =========================
   INIT
========================= */
async function init() {
  await generateDeviceFingerprint();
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
        hasVotedThisWeek(currentCategory) ||
        (await VotesService.hasVoted(currentCategory, fingerprint));

      renderCandidates(
        [...candidates].sort((a, b) => b.votes - a.votes),
        hasVoted
      );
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
    candidateGrid.innerHTML = `<p style="text-align:center">Chưa có dữ liệu</p>`;
    return;
  }

  candidates.forEach((c, i) => {
    candidateGrid.innerHTML += renderCandidateCard(c, i + 1, hasVoted);
  });
}

function renderCandidateCard(candidate, rank, hasVoted) {
  return `
    <div class="candidate-card">

      <div class="candidate-image-wrapper">
        <img
          class="candidate-image"
          src="${candidate.image}"
          alt="${candidate.name}"
        />
      </div>

      <h3 class="candidate-name">${candidate.name}</h3>

      <div class="candidate-stats">
        <span>❤️ ${candidate.votes || 0}</span>
      </div>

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

/* =========================
   VOTE
========================= */
window.vote = async function (candidateId) {
  try {
    const fingerprint = await getDeviceFingerprintForCategory(currentCategory);

    const voted =
      hasVotedThisWeek(currentCategory) ||
      (await VotesService.hasVoted(currentCategory, fingerprint));

    if (voted) {
      showVoteModal();
      return;
    }

    await CandidatesService.vote(candidateId);
    await VotesService.recordVote(currentCategory, candidateId, fingerprint);

    markVotedThisWeek(currentCategory);

    // 🔥 reload UI ngay lập tức
    loadCandidates();
    showVoteModal();
  } catch (err) {
    console.error(err);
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
