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

/* =====================
   INIT FIREBASE
===================== */
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

/* =====================
   CANDIDATES
===================== */
export const CandidatesService = {
  subscribeToCategory(category, callback) {
    const q = query(
      collection(db, "candidates"),
      where("category", "==", category),
      where("active", "==", true),
      orderBy("votes", "desc")
    );

    return onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      callback(data);
    });
  },

  async vote(candidateId) {
    const ref = doc(db, "candidates", candidateId);
    await updateDoc(ref, {
      votes: increment(1),
    });
  },
};

/* =====================
   VOTES (MONTHLY)
===================== */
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
    await addDoc(collection(db, "votes"), {
      category,
      candidateId,
      fingerprint,
      monthKey: getCurrentMonthKey(),
      createdAt: serverTimestamp(),
    });
  },
};
