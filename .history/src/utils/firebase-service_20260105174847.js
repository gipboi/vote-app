import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { ADMIN_EMAILS, firebaseConfig } from "../config/firebase.js";
import { getCurrentWeekKey } from "./fingerprint.js";
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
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
}
// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

/**
 * Candidates Service
 */
export const CandidatesService = {
  /**
   * Get all candidates for a category
   */
  async getByCategory(category) {
    const q = query(
      collection(db, "candidates"),
      where("category", "==", category),
      where("active", "==", true),
      orderBy("votes", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  },

  /**
   * Get all candidates (admin)
   */
  async getAll() {
    const snapshot = await getDocs(collection(db, "candidates"));
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  },

  /**
   * Add a candidate
   */
  async add(candidateData) {
    return await addDoc(collection(db, "candidates"), {
      ...candidateData,
      votes: 0,
      active: true,
      createdAt: serverTimestamp(),
    });
  },

  /**
   * Update a candidate
   */
  async update(candidateId, updates) {
    const candidateRef = doc(db, "candidates", candidateId);
    return await updateDoc(candidateRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  },

  /**
   * Delete a candidate (soft delete)
   */
  async delete(candidateId) {
    return await this.update(candidateId, { active: false });
  },

  /**
   * Permanently delete a candidate
   */
  async hardDelete(candidateId) {
    const candidateRef = doc(db, "candidates", candidateId);
    return await deleteDoc(candidateRef);
  },

  /**
   * Vote for a candidate
   */
  async vote(candidateId) {
    const candidateRef = doc(db, "candidates", candidateId);
    return await updateDoc(candidateRef, {
      votes: increment(1),
    });
  },

  /**
   * Listen to real-time updates
   */
  subscribeToCategory(category, callback) {
    const q = query(
      collection(db, "candidates"),
      where("category", "==", category),
      where("active", "==", true),
      orderBy("votes", "desc")
    );
    return onSnapshot(q, (snapshot) => {
      const candidates = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      callback(candidates);
    });
  },
};

/**
 * Votes Service
 */
export const VotesService = {
  /**
   * Check if fingerprint has voted
   */
  async hasVoted(category, fingerprint) {
    const q = query(
      collection(db, "votes"),
      where("category", "==", category),
      where("fingerprint", "==", fingerprint)
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
  },

  /**
   * Record a vote
   */
  async recordVote(category, candidateId, fingerprint) {
    return await addDoc(collection(db, "votes"), {
      category,
      candidateId,
      fingerprint,
      timestamp: serverTimestamp(),
    });
  },
};

/**
 * Authentication Service
 */
export const AuthService = {
  /**
   * Sign in with Google
   */
  async signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    try {
      // Try popup first
      return await signInWithPopup(auth, provider);
    } catch (error) {
      // Fallback to redirect
      if (error.code === "auth/popup-blocked") {
        return await signInWithRedirect(auth, provider);
      }
      throw error;
    }
  },

  /**
   * Handle redirect result
   */
  async handleRedirectResult() {
    return await getRedirectResult(auth);
  },

  /**
   * Sign out
   */
  async signOut() {
    return await signOut(auth);
  },

  /**
   * Listen to auth state changes
   */
  onAuthStateChange(callback) {
    return onAuthStateChanged(auth, callback);
  },

  /**
   * Check if user is admin
   */
  isAdmin(user) {
    if (!user || !user.email) return false;
    return ADMIN_EMAILS.includes(user.email.toLowerCase());
  },
};

/**
 * QR Code Service
 */
export const QRCodeService = {
  /**
   * Generate QR code for category
   */
  async generate(category) {
    const baseUrl = window.location.origin;
    const url = `${baseUrl}/?category=${category}`;

    // Using QR Server API
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
      url
    )}`;

    return {
      url,
      qrUrl,
      category,
    };
  },

  /**
   * Get all QR codes
   */
  async getAll(categories) {
    return Promise.all(
      categories.map(async (cat) => {
        const qr = await this.generate(cat.id);
        return {
          ...qr,
          name: cat.name,
          emoji: cat.emoji,
        };
      })
    );
  },
};




export default {
  CandidatesService,
  VotesService,
  AuthService,
  QRCodeService,
};
