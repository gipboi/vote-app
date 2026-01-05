import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { getCurrentWeekKey } from "./fingerprint.js";
import { db } from "./firebase-init.js";

export const VotesService = {
  async hasVoted(category, fingerprint) {
    const weekKey = getCurrentWeekKey();

    const q = query(
      collection(db, "votes"),
      where("category", "==", category),
      where("fingerprint", "==", fingerprint),
      where("weekKey", "==", weekKey)
    );

    const snapshot = await getDocs(q);
    return !snapshot.empty;
  },

  async recordVote(category, candidateId, fingerprint) {
    return await addDoc(collection(db, "votes"), {
      category,
      candidateId,
      fingerprint,
      weekKey: getCurrentWeekKey(),
      createdAt: serverTimestamp(),
    });
  },
};
