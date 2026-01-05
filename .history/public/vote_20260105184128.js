import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import { getCurrentMonthKey } from "./fingerprint.js";
import { db } from "./firebase-service.js";

/**
 * Votes Service
 * - Mỗi thiết bị chỉ vote 1 lần / category / tháng
 */
export const VotesService = {
  /**
   * Kiểm tra thiết bị đã vote trong tháng chưa
   */
  async hasVoted(category, fingerprint) {
    const monthKey = getCurrentMonthKey();

    const q = query(
      collection(db, "votes"),
      where("category", "==", category),
      where("fingerprint", "==", fingerprint),
      where("monthKey", "==", monthKey)
    );

    const snapshot = await getDocs(q);
    return !snapshot.empty;
  },

  /**
   * Ghi nhận vote
   */
  async recordVote(category, candidateId, fingerprint) {
    return await addDoc(collection(db, "votes"), {
      category,
      candidateId,
      fingerprint,
      monthKey: getCurrentMonthKey(),
      createdAt: serverTimestamp(),
    });
  },
};
