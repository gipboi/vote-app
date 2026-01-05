import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import { firebaseConfig } from "../config/firebase.js";
import { getCurrentWeekKey } from "./fingerprint.js";

/* ================= INIT ================= */

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

/* ================= CANDIDATES ================= */

export const CandidatesService = {
  async getByCategory(category) {
    const q = query(
      collection(db, "candidates"),
      where("category", "==", category),
      where("active", "==", true),
      orderBy("votes", "desc")
    );

    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async vote(candidateId) {
    return updateDoc(doc(db, "candidates", candidateId), {
      votes: increment(1),
    });
  },

  subscribeToCategory(category, callback) {
    const q = query(
      collection(db, "candidates"),
      where("category", "==", category),
      where("active", "==", true),
      orderBy("votes", "desc")
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const candidates = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        callback(candidates);
      },
      (error) => {
        console.error("🔥 Firestore snapshot error:", error);
        callback([]); // để UI thoát loading
      }
    );
  },
};

/* ================= VOTES (1 LẦN / TUẦN) ================= */

export const VotesService = {
  /**
   * Check if fingerprint has voted THIS WEEK
   */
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

  /**
   * Record a vote (1 vote / week / device)
   */
  async recordVote(category, candidateId, fingerprint) {
    const weekKey = getCurrentWeekKey();

    const voteId = `${fingerprint}_${category}_${weekKey}`;

    await setDoc(doc(db, "votes", voteId), {
      fingerprint,
      category,
      candidateId,
      weekKey,
      createdAt: serverTimestamp(),
    });
  },
};
