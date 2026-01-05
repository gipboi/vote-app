// Firebase Configuration
export const firebaseConfig = {
  apiKey: "AIzaSyCES4363Hk0jlODohemiesDTzU4RJOyxOo",
  authDomain: "vote-noi-bo.firebaseapp.com",
  projectId: "vote-noi-bo",
  storageBucket: "vote-noi-bo.firebasestorage.app",
  messagingSenderId: "489104043874",
  appId: "1:489104043874:web:5d9a41a9feffa99595063b",
};

// Admin email whitelist (update with your admin emails)
export const ADMIN_EMAILS = [
  "nguyenthanhdat1272003@gmail.com",
  // Add more admin emails here
];

// Voting categories
export const CATEGORIES = [
  {
    id: "most-supportive",
    name: "Nhân sự hỗ trợ phòng nhiều nhất",
    emoji: "🤝",
  },
  {
    id: "most-loved",
    name: "Nhân sự được yêu thích nhất",
    emoji: "❤️",
  },
];

// Vote prevention settings
export const VOTE_SETTINGS = {
  enableDeviceFingerprint: true,
  enableLocalStorage: true,
  enableIPCheck: false, // Requires backend implementation
};
