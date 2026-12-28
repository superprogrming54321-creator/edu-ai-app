document.addEventListener("DOMContentLoaded", () => {
    const API_BASE = "/api/users";

    const accountsListEl = document.getElementById("accounts-list");
    const adminUsernameEl = document.getElementById("admin-username");
    const mainDocForm = document.getElementById("main-doc-form");
    const docTitleInput = document.getElementById("doc-title");
    const fileInput = document.getElementById("main-doc-file");
    const fileNameLabel = document.getElementById("selected-file-name");
    const uploadBtn = mainDocForm ? mainDocForm.querySelector('button[type="submit"]') : null;

    const savedAdminName = localStorage.getItem("username");
    if (savedAdminName && adminUsernameEl) {
        adminUsernameEl.textContent = `الأدمن: ${savedAdminName}`;
    }

    function getAdminId() {
        return (localStorage.getItem("userId") || "").trim();
    }

    function getAuthHeaders(extra = {}) {
        const token = localStorage.getItem("token");
        const headers = { ...extra };
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }
        return headers;
    }

    function ensureAdminSession() {
        const adminId = getAdminId();
        if (!adminId) {
            alert("يرجى تسجيل الدخول بحساب الأدمن أولاً");
            return null;
        }
        return adminId;
    }

    // 1. جلب الحسابات من الباك إند وعرضها
    async function loadAccounts() {
        if (!accountsListEl) return;

        const adminId = getAdminId();
        if (!adminId) {
            accountsListEl.innerHTML =
                '<p class="card-subtitle" style="text-align: center;">يرجى تسجيل الدخول بحساب الأدمن أولاً</p>';
            return;
        }

        try {
            const url = `${API_BASE}/get_user_accountes?userId=${encodeURIComponent(adminId)}`;
            const response = await fetch(url, {
                method: "GET",
                headers: getAuthHeaders({ "Content-Type": "application/json" })
            });

            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.message || "فشل جلب الحسابات");
            }

            const users = Array.isArray(result.data) ? result.data : [];
            renderAccounts(users);
        } catch (error) {
            console.error("Error loading accounts:", error);
            accountsListEl.innerHTML = `<p class="card-subtitle" style="text-align: center;">${error.message || "تعذر تحميل الحسابات"}</p>`;
        }
    }

    function renderAccounts(users) {
        if (!users.length) {
            accountsListEl.innerHTML =
                '<p class="card-subtitle" style="text-align: center;">لا توجد حسابات مسجلة حالياً</p>';
            return;
        }

        accountsListEl.innerHTML = "";

        users.forEach((user) => {
            const isBlocked = user.status === "block";
            const displayName = user.User_name || user.username || "مستخدم بدون اسم";
            const displayEmail = user.email || "";

            const item = document.createElement("div");
            item.className = "account-item";
            item.dataset.userId = user._id;

            const infoDiv = document.createElement("div");
            infoDiv.className = "account-info";

            const nameSpan = document.createElement("span");
            nameSpan.className = "account-name";
            nameSpan.textContent = displayName;

            const emailSpan = document.createElement("span");
            emailSpan.className = "account-email";
            emailSpan.textContent = displayEmail;

            infoDiv.appendChild(nameSpan);
            infoDiv.appendChild(emailSpan);

            const actionsDiv = document.createElement("div");
            actionsDiv.className = "account-actions";

            const pill = document.createElement("span");
            pill.className = `status-pill ${isBlocked ? "blocked-pill" : "active-pill"}`;
            pill.textContent = isBlocked ? "محظور" : "نشط";

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `action-btn ${isBlocked ? "unblock-btn" : "block-btn"}`;
            btn.textContent = isBlocked ? "إلغاء الحظر" : "حظر";
            btn.addEventListener("click", () =>
                toggleAccountStatus(user._id, isBlocked ? "unblock" : "block", btn)
            );

            actionsDiv.appendChild(pill);
            actionsDiv.appendChild(btn);

            item.appendChild(infoDiv);
            item.appendChild(actionsDiv);
            accountsListEl.appendChild(item);
        });
    }

    // 2. حظر أو فك حظر حساب مستخدم
    async function toggleAccountStatus(userId, nextStatus, btn) {
        const adminId = ensureAdminSession();
        if (!adminId) return;

        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "جاري التحديث...";

        try {
            const response = await fetch(`${API_BASE}/blockorunblockuser/${encodeURIComponent(userId)}`, {
                method: "POST",
                headers: getAuthHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({
                    status: nextStatus,
                    userId: adminId,
                    adminId: adminId
                })
            });

            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.message || "فشل تحديث حالة الحساب");
            }

            await loadAccounts();
        } catch (error) {
            console.error("Error updating status:", error);
            alert(error.message || "حدث خطأ أثناء تحديث حالة الحساب");
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }

    // تحديث اسم الملف المختار
    if (fileInput && fileNameLabel) {
        fileInput.addEventListener("change", () => {
            if (fileInput.files.length > 0) {
                fileNameLabel.textContent = fileInput.files[0].name;
            } else {
                fileNameLabel.textContent = "PDF, DOCX, PPTX";
            }
        });
    }

    // 3. رفع ملف PDF بواسطة الأدمن إلى حساب الأدمن نفسه في مجلد uploads ببادئة admin_
    if (mainDocForm) {
        mainDocForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const adminId = ensureAdminSession();
            if (!adminId) return;

            const file = fileInput && fileInput.files ? fileInput.files[0] : null;
            const title = docTitleInput ? docTitleInput.value.trim() : "";

            if (!file) {
                alert("يرجى اختيار ملف أولاً");
                return;
            }

            const formData = new FormData();
            formData.append("UserId", adminId);
            formData.append("userId", adminId);
            formData.append("adminId", adminId);
            if (title) {
                formData.append("title", title);
            }
            formData.append("file", file);

            const originalBtnText = uploadBtn ? uploadBtn.textContent : "رفع المستند الرئيسي";
            if (uploadBtn) {
                uploadBtn.disabled = true;
                uploadBtn.textContent = "جاري الرفع...";
            }

            try {
                const response = await fetch(`${API_BASE}/Admin_Upload`, {
                    method: "POST",
                    headers: getAuthHeaders(),
                    body: formData
                });

                const result = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(result.message || "فشل رفع الملف");
                }

                alert(`تم رفع الملف بنجاح (${result.storedFileName || "admin_..."})`);
                mainDocForm.reset();
                if (fileNameLabel) {
                    fileNameLabel.textContent = "PDF, DOCX, PPTX";
                }
                await loadAccounts();
            } catch (error) {
                console.error("Error uploading admin file:", error);
                alert(error.message || "حدث خطأ أثناء رفع الملف");
            } finally {
                if (uploadBtn) {
                    uploadBtn.disabled = false;
                    uploadBtn.textContent = originalBtnText;
                }
            }
        });
    }

    loadAccounts();
});