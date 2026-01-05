import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  addDoc,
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

import { firebaseConfig } from "../config/firebase.js";
import { getCurrentMonthKey } from "./fingerprint.js";

/* =========================
   INIT FIREBASE
========================= */
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

/* =========================
   CANDIDATES SERVICE
========================= */
export const CandidatesService = {
  async vote(candidateId) {
    const ref = doc(db, "candidates", candidateId);
    return updateDoc(ref, {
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

    return onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      callback(data);
    });
  },
};

/* =========================
   VOTES SERVICE (MONTHLY)
========================= */
export const VotesService = {
  async hasVoted(category, fingerprint) {
    const monthKey = getCurrentMonthKey();

    const q = query(
      collection(db, "votes"),
      where("category", "==", category),
      where("fingerprint", "==", fingerprint),
      where("monthKey", "==", monthKey)
    );

    const snap = await getDocs(q);
    return !snap.empty;
  },

  async recordVote(category, candidateId, fingerprint) {
    return addDoc(collection(db, "votes"), {
      category,
      candidateId,
      fingerprint,
      monthKey: getCurrentMonthKey(),
      createdAt: serverTimestamp(),
    });
  },
};
