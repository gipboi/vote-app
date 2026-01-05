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

import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import { ADMIN_EMAILS, firebaseConfig } from "../config/firebase.js";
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

    return onSnapshot(q, (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  },
};

/* ================= VOTES (1 LẦN / TUẦN) ================= */

export const VotesService = {
  async hasVoted(category, fingerprint) {
    const weekKey = getCurrentWeekKey();

    const q = query(
      collection(db, "votes"),
      where("category", "==", category),
      where("fingerprint", "==", fingerprint),
      where("weekKey", "==", weekKey)
    );

    const snap = await getDocs(q);
    return !snap.empty;
  },

  async recordVote(category, candidateId, fingerprint) {
    const weekKey = getCurrentWeekKey();

    await addDoc(collection(db, "votes"), {
      category,
      candidateId,
      fingerprint,
      weekKey,
      createdAt: serverTimestamp(),
    });
  },
};

/* ================= AUTH ================= */

export const AuthService = {
  async signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    try {
      return await signInWithPopup(auth, provider);
    } catch (e) {
      if (e.code === "auth/popup-blocked") {
        return signInWithRedirect(auth, provider);
      }
      throw e;
    }
  },

  handleRedirectResult() {
    return getRedirectResult(auth);
  },

  signOut() {
    return signOut(auth);
  },

  onAuthStateChange(cb) {
    return onAuthStateChanged(auth, cb);
  },

  isAdmin(user) {
    return user?.email && ADMIN_EMAILS.includes(user.email.toLowerCase());
  },
};
