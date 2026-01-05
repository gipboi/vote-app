import { CATEGORIES } from "../src/config/firebase.js";
import {
  AuthService,
  CandidatesService,
  QRCodeService,
} from "../src/utils/firebase-service.js";

// State
let currentUser = null;
let isAdmin = false;
let uploadedImageFile = null;

// Initialize
function init() {
  console.log("Admin panel initializing...");

  // Populate category filters
  populateCategoryFilters();

  // Add image preview handler
  const imageInput = document.getElementById("candidateImage");
  if (imageInput) {
    imageInput.addEventListener("change", handleImagePreview);
  }

  // Handle redirect result (if any)
  AuthService.handleRedirectResult()
    .then((result) => {
      if (result && result.user) {
        console.log("Redirect sign-in successful:", result.user.email);
      }
    })
    .catch((error) => {
      console.error("Redirect error:", error);
    });

  // Listen to auth state changes
  AuthService.onAuthStateChange((user) => {
    console.log("Auth state changed:", user?.email || "Not logged in");
    currentUser = user;
    isAdmin = AuthService.isAdmin(user);

    updateUI();

    if (isAdmin) {
      loadResults();
      loadQRCodes();
    }
  });
}

/**
 * Update UI based on auth state
 */
function updateUI() {
  const loginBtn = document.getElementById("loginBtn");
  const userInfo = document.getElementById("userInfo");
  const adminContent = document.getElementById("adminContent");
  const accessDenied = document.getElementById("accessDenied");

  if (!currentUser) {
    // Chưa đăng nhập
    loginBtn.style.display = "inline-block";
    loginBtn.textContent = "Đăng nhập Google";

    userInfo.classList.add("hidden");
    adminContent.classList.add("hidden");
    accessDenied.classList.add("hidden");
  } else {
    // Đã đăng nhập (admin hoặc không)
    loginBtn.style.display = "inline-block";
    loginBtn.textContent = "Đăng xuất";

    userInfo.classList.remove("hidden");

    // Update user info
    document.getElementById("userAvatar").src =
      currentUser.photoURL || "https://via.placeholder.com/50";
    document.getElementById("userName").textContent =
      currentUser.displayName || "User";
    document.getElementById("userEmail").textContent = currentUser.email;

    if (isAdmin) {
      adminContent.classList.remove("hidden");
      accessDenied.classList.add("hidden");
    } else {
      adminContent.classList.add("hidden");
      accessDenied.classList.remove("hidden");
    }
  }
}

/**
 * Handle authentication (login/logout)
 */
window.handleAuth = async function () {
  try {
    if (currentUser) {
      // Logout
      await AuthService.signOut();
      alert("Đã đăng xuất thành công!");
    } else {
      // Login
      await AuthService.signInWithGoogle();
    }
  } catch (error) {
    console.error("Auth error:", error);
    alert("Lỗi xác thực: " + error.message);
  }
};

/**
 * Handle image preview
 */
function handleImagePreview(event) {
  const file = event.target.files[0];
  if (!file) {
    document.getElementById("imagePreview").style.display = "none";
    uploadedImageFile = null;
    return;
  }

  // Validate file type
  if (!file.type.startsWith("image/")) {
    alert("⚠️ Vui lòng chọn file ảnh (JPG, PNG, GIF)");
    event.target.value = "";
    return;
  }

  // Validate file size (5MB max)
  if (file.size > 5 * 1024 * 1024) {
    alert("⚠️ Ảnh quá lớn! Vui lòng chọn ảnh nhỏ hơn 5MB");
    event.target.value = "";
    return;
  }

  // Store file for upload
  uploadedImageFile = file;

  // Show preview
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("previewImg").src = e.target.result;
    document.getElementById("imagePreview").style.display = "block";
  };
  reader.readAsDataURL(file);
}

/**
 * Upload image to ImgBB (free image hosting)
 */
async function uploadImageToImgBB(file) {
  // Using ImgBB API - free tier, no registration needed for basic use
  const apiKey = "d0d9e1c47d804f8190c5d7a5c5b4c5e3"; // Public demo key

  const formData = new FormData();
  formData.append("image", file);

  try {
    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${apiKey}`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

    if (data.success) {
      return data.data.url;
    } else {
      throw new Error(data.error.message || "Upload failed");
    }
  } catch (error) {
    console.error("ImgBB upload error:", error);
    throw new Error("Không thể upload ảnh. Vui lòng thử lại!");
  }
}

/**
 * Convert image to base64 and store in Firestore (alternative method)
 */
async function convertImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Populate category filters
 */
function populateCategoryFilters() {
  const categoryFilter = document.getElementById("categoryFilter");
  const candidateCategory = document.getElementById("candidateCategory");

  const options = [
    '<option value="">Tất cả danh mục</option>',
    ...CATEGORIES.map(
      (cat) => `<option value="${cat.id}">${cat.emoji} ${cat.name}</option>`
    ),
  ].join("");

  const optionsWithoutAll = CATEGORIES.map(
    (cat) => `<option value="${cat.id}">${cat.emoji} ${cat.name}</option>`
  ).join("");

  categoryFilter.innerHTML = options;
  candidateCategory.innerHTML = optionsWithoutAll;
}

/**
 * Load results
 */
window.loadResults = async function () {
  if (!isAdmin) return;

  const categoryFilter = document.getElementById("categoryFilter").value;
  const resultsTable = document.getElementById("resultsTable");

  resultsTable.innerHTML =
    '<tr><td colspan="7" style="text-align: center;">Đang tải...</td></tr>';

  try {
    let candidates = await CandidatesService.getAll();

    // Filter by category if selected
    if (categoryFilter) {
      candidates = candidates.filter((c) => c.category === categoryFilter);
    }

    // Sort by votes
    candidates.sort((a, b) => b.votes - a.votes);

    if (candidates.length === 0) {
      resultsTable.innerHTML =
        '<tr><td colspan="7" style="text-align: center;">Chưa có ứng viên nào.</td></tr>';
      return;
    }

    // Render table
    resultsTable.innerHTML = candidates
      .map((candidate, index) => {
        const rank = index + 1;
        const category = CATEGORIES.find((c) => c.id === candidate.category);
        const categoryName = category
          ? `${category.emoji} ${category.name}`
          : candidate.category;

        return `
        <tr>
          <td><strong>${rank}</strong></td>
          <td>
            <img src="${
              candidate.avatar ||
              candidate.image ||
              "https://via.placeholder.com/50"
            }" 
                 alt="${candidate.name}"
                 onerror="this.src='https://via.placeholder.com/50?text=No+Image'" />
          </td>
          <td><strong>${candidate.name}</strong></td>
          <td>${categoryName}</td>
          <td><strong>❤️ ${candidate.votes || 0}</strong></td>
          <td>
            <span style="color: ${
              candidate.active ? "green" : "red"
            }; font-weight: 600;">
              ${candidate.active ? "✓ Hoạt động" : "✗ Vô hiệu"}
            </span>
          </td>
          <td>
            <div class="action-buttons">
              <button class="action-btn edit-btn" onclick="editCandidate('${
                candidate.id
              }')">
                ✏️ Sửa
              </button>
              <button class="action-btn delete-btn" onclick="deleteCandidate('${
                candidate.id
              }', '${candidate.name}')">
                🗑️ Xóa
              </button>
            </div>
          </td>
        </tr>
      `;
      })
      .join("");
  } catch (error) {
    console.error("Error loading results:", error);
    resultsTable.innerHTML =
      '<tr><td colspan="7" style="text-align: center; color: red;">Lỗi tải dữ liệu!</td></tr>';
  }
};

/**
 * Add candidate
 */
window.addCandidate = async function () {
  if (!isAdmin) return;

  const name = document.getElementById("candidateName").value.trim();
  const category = document.getElementById("candidateCategory").value;
  const imageFile = uploadedImageFile;

  if (!name || !category) {
    alert("⚠️ Vui lòng điền đầy đủ Tên và Danh mục!");
    return;
  }

  if (!imageFile) {
    alert("⚠️ Vui lòng chọn ảnh cho ứng viên!");
    return;
  }

  const addBtn = document.getElementById("addCandidateBtn");
  addBtn.disabled = true;
  addBtn.textContent = "⏳ Đang upload ảnh...";

  try {
    // Upload image to ImgBB
    let avatarUrl;
    try {
      avatarUrl = await uploadImageToImgBB(imageFile);
    } catch (uploadError) {
      // Fallback: Convert to base64 and store in Firestore
      console.log("ImgBB upload failed, using base64 fallback");
      avatarUrl = await convertImageToBase64(imageFile);
    }

    addBtn.textContent = "⏳ Đang lưu dữ liệu...";

    await CandidatesService.add({
      name,
      avatar: avatarUrl,
      image: avatarUrl,
      category,
      active: true,
      votes: 0,
      createdAt: Date.now(),
    });

    alert("✅ Đã thêm ứng viên thành công!");

    // Clear form
    document.getElementById("candidateName").value = "";
    document.getElementById("candidateImage").value = "";
    document.getElementById("imagePreview").style.display = "none";
    uploadedImageFile = null;

    // Reload results
    loadResults();
  } catch (error) {
    console.error("Error adding candidate:", error);
    alert("❌ Lỗi khi thêm ứng viên: " + error.message);
  } finally {
    addBtn.disabled = false;
    addBtn.textContent = "➕ Thêm ứng viên";
  }
};

/**
 * Edit candidate (simplified - prompts for new values)
 */
window.editCandidate = async function (candidateId) {
  if (!isAdmin) return;

  const newName = prompt("Nhập tên mới (để trống để giữ nguyên):");
  const changeImage = confirm("Bạn có muốn thay đổi ảnh không?");

  const updates = {};
  if (newName) updates.name = newName;

  if (changeImage) {
    // Create a temporary file input
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";

    fileInput.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        alert("⏳ Đang upload ảnh mới...");

        // Upload new image
        let newAvatarUrl;
        try {
          newAvatarUrl = await uploadImageToImgBB(file);
        } catch (uploadError) {
          newAvatarUrl = await convertImageToBase64(file);
        }

        updates.avatar = newAvatarUrl;
        updates.image = newAvatarUrl;

        // Update candidate with new data
        if (Object.keys(updates).length > 0) {
          await CandidatesService.update(candidateId, updates);
          alert("✅ Đã cập nhật ứng viên!");
          loadResults();
        }
      } catch (error) {
        console.error("Error updating candidate:", error);
        alert("❌ Lỗi khi cập nhật: " + error.message);
      }
    };

    fileInput.click();
  } else {
    // Just update name if provided
    if (Object.keys(updates).length === 0) {
      alert("Không có thay đổi nào!");
      return;
    }

    try {
      await CandidatesService.update(candidateId, updates);
      alert("✅ Đã cập nhật ứng viên!");
      loadResults();
    } catch (error) {
      console.error("Error updating candidate:", error);
      alert("❌ Lỗi khi cập nhật: " + error.message);
    }
  }
};

/**
 * Delete candidate (soft delete)
 */
window.deleteCandidate = async function (candidateId, candidateName) {
  if (!isAdmin) return;

  const confirmed = confirm(
    `Bạn có chắc chắn muốn xóa "${candidateName}"?\n\nẨn viên sẽ bị ẩn khỏi danh sách bình chọn.`
  );

  if (!confirmed) return;

  try {
    await CandidatesService.delete(candidateId);
    alert("✅ Đã xóa ứng viên!");
    loadResults();
  } catch (error) {
    console.error("Error deleting candidate:", error);
    alert("❌ Lỗi khi xóa: " + error.message);
  }
};

/**
 * Import from Excel
 */
window.importExcel = async function (event) {
  if (!isAdmin) return;

  const file = event.target.files[0];
  if (!file) return;

  try {
    const reader = new FileReader();

    reader.onload = async (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: "array" });

      // Get first sheet
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet);

      console.log("Imported rows:", rows);

      let successCount = 0;
      let errorCount = 0;

      for (const row of rows) {
        try {
          // Expected columns: name, avatar, category
          const name = row.name || row.Name || row.Tên;
          const avatar = row.avatar || row.Avatar || row.Ảnh || row["Link ảnh"];
          const category = row.category || row.Category || row["Danh mục"];

          if (!name || !avatar || !category) {
            console.warn(
              "Skipping invalid row (missing name, avatar, or category):",
              row
            );
            errorCount++;
            continue;
          }

          await CandidatesService.add({
            name,
            avatar,
            image: avatar,
            category,
            country: null, // No longer using country
          });

          successCount++;
        } catch (error) {
          console.error("Error importing row:", row, error);
          errorCount++;
        }
      }

      alert(
        `✅ Hoàn thành import!\n\nThành công: ${successCount}\nLỗi: ${errorCount}`
      );

      // Clear file input
      event.target.value = "";

      // Reload results
      loadResults();
    };

    reader.readAsArrayBuffer(file);
  } catch (error) {
    console.error("Error importing Excel:", error);
    alert("❌ Lỗi khi import Excel: " + error.message);
  }
};

/**
 * Download Excel template
 */
window.downloadTemplate = function () {
  const template = [
    ["name", "avatar", "category"],
    ["Nguyễn Văn A", "https://i.pravatar.cc/300?img=1", "most-supportive"],
    ["Trần Thị B", "https://i.pravatar.cc/300?img=2", "most-loved"],
  ];

  const ws = XLSX.utils.aoa_to_sheet(template);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Candidates");

  XLSX.writeFile(wb, "candidates_template.xlsx");
};

/**
 * Load QR codes
 */
async function loadQRCodes() {
  if (!isAdmin) return;

  const container = document.getElementById("qrCodesContainer");
  container.innerHTML =
    '<p style="text-align: center; color: white;">Đang tạo mã QR...</p>';

  try {
    const qrCodes = await QRCodeService.getAll(CATEGORIES);

    container.innerHTML = qrCodes
      .map(
        (qr) => `
        <div class="qr-card">
          <h3>${qr.emoji} ${qr.name}</h3>
          <img src="${qr.qrUrl}" alt="${qr.name} QR Code" />
          <div class="qr-url">${qr.url}</div>
          <button class="auth-button" onclick="downloadQR('${qr.qrUrl}', '${qr.category}')">
            📥 Tải xuống
          </button>
        </div>
      `
      )
      .join("");
  } catch (error) {
    console.error("Error loading QR codes:", error);
    container.innerHTML =
      '<p style="text-align: center; color: red;">Lỗi tạo mã QR!</p>';
  }
}

/**
 * Download QR code
 */
window.downloadQR = async function (qrUrl, category) {
  try {
    const response = await fetch(qrUrl);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr_code_${category}.png`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error("Error downloading QR:", error);
    alert("Lỗi khi tải QR code!");
  }
};

// Initialize on load
init();
