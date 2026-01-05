import { CATEGORIES } from "../src/config/firebase.js";
import {
  getDeviceFingerprintForCategory,
  hasVotedFromDevice,
  markDeviceAsVoted,
} from "../src/utils/fingerprint.js";
import {
  CandidatesService,
  VotesService,
} from "../src/utils/firebase-service.js";

let currentCategory = null;
let unsubscribe = null;

async function init() {
  renderCategories();

  const category =
    new URLSearchParams(window.location.search).get("category") ||
    CATEGORIES[0].id;

  selectCategory(category);
}

function renderCategories() {
  document.getElementById("categoryButtons").innerHTML = CATEGORIES.map(
    (cat) => `
      <button class="category-button"
        onclick="selectCategory('${cat.id}')">
        ${cat.emoji} ${cat.name}
      </button>
    `
  ).join("");
}

window.selectCategory = function (categoryId) {
  currentCategory = categoryId;

  if (unsubscribe) unsubscribe();

  document.getElementById("loadingState").style.display = "block";

  unsubscribe = CandidatesService.subscribeToCategory(
    currentCategory,
    async (candidates) => {
      document.getElementById("loadingState").style.display = "none";

      const fingerprint = await getDeviceFingerprintForCategory(
        currentCategory
      );
      const hasVoted =
        hasVotedFromDevice(currentCategory) ||
        (await VotesService.hasVoted(currentCategory, fingerprint));

      renderCandidates(
        [...candidates].sort((a, b) => b.votes - a.votes),
        hasVoted
      );
    }
  );
};

function renderCandidates(candidates, hasVoted) {
  const grid = document.getElementById("candidateGrid");
  const podium = document.getElementById("podiumContainer");

  grid.innerHTML = "";
  podium.innerHTML = "";
  podium.style.display = "flex";

  candidates.forEach((c, i) => {
    const html = `
      <div class="candidate-card">
        <div class="candidate-image-wrapper">
          <img src="${c.image}" class="candidate-image"/>
        </div>

        <div class="candidate-stats">
          ❤️ ${c.votes || 0}
        </div>

        <h3 class="candidate-name">${c.name}</h3>

        <button class="vote-button"
          ${hasVoted ? "disabled" : ""}
          onclick="vote('${c.id}')">
          ${hasVoted ? "Đã bình chọn" : "VOTE"}
        </button>
      </div>
    `;

    if (i < 3) podium.innerHTML += html;
    else grid.innerHTML += html;
  });
}

window.vote = async function (candidateId) {
  try {
    const fingerprint = await getDeviceFingerprintForCategory(currentCategory);

    if (
      hasVotedFromDevice(currentCategory) ||
      (await VotesService.hasVoted(currentCategory, fingerprint))
    ) {
      showVoteModal();
      return;
    }

    await CandidatesService.vote(candidateId);
    await VotesService.recordVote(currentCategory, candidateId, fingerprint);
    markDeviceAsVoted(currentCategory);

    showVoteModal();
  } catch (e) {
    console.error(e);
    alert("Vote thất bại");
  }
};

function showVoteModal() {
  document.getElementById("voteModal").style.display = "flex";
}

window.closeModal = () =>
  (document.getElementById("voteModal").style.display = "none");

init();
