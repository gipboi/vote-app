import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  collection,
  doc,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { firebaseConfig } from "../config/firebase.js";

// Init Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

/**
 * Candidates Service
 */
export const CandidatesService = {
  /**
   * Vote (tăng số vote real-time)
   */
  async vote(candidateId) {
    const ref = doc(db, "candidates", candidateId);
    await updateDoc(ref, {
      votes: increment(1),
    });
  },

  /**
   * Realtime subscribe
   */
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
};
