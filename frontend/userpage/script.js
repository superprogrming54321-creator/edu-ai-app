document.addEventListener("DOMContentLoaded", () => {
    // 1. التحقق من تسجيل الدخول وجلب الـ UserId المخزن في المتصفح
    const userId = localStorage.getItem("userId");

    if (!userId) {
        alert("يرجى تسجيل الدخول أولاً!");
        window.location.href = "../login/index.html";
        return;
    }

    // عناصر الواجهة (DOM Elements)
    const usernameDisplay = document.getElementById("username-display");
    const filesListContainer = document.querySelector(".files-list");
    const uploadForm = document.getElementById("uploadForm");
    const fileInput = document.getElementById("pdfFile");
    const submitBtn = document.querySelector(".submit-btn");
    const uploadText = document.querySelector(".upload-text");

    const API_BASE = "/api/users";

    // استخراج اسم الملف المخزن على السيرفر من مسار filePath
    function extractStoredFileName(filePath) {
        if (!filePath) return "";
        return String(filePath).split(/[/\\]/).pop();
    }

    // بناء رابط فتح الملف من الباك إند عبر Open_files
    function buildOpenFileUrl(file) {
        const storedName = extractStoredFileName(file.filePath);
        return `${API_BASE}/Open_files/${encodeURIComponent(storedName)}`;
    }

    // بناء رابط حذف الملف من الباك إند عبر Deletefile
    function buildDeleteFileUrl(file) {
        const storedName = extractStoredFileName(file.filePath) || file.fileName;
        return `${API_BASE}/Deletefile/${encodeURIComponent(userId)}/${encodeURIComponent(storedName)}`;
    }

    // فتح الملف في تبويب جديد أو جلب الـ Blob عند الحاجة (مثلاً مع Authorization)
    async function openUserPdfFile(file, event) {
        const openUrl = buildOpenFileUrl(file);
        const token = localStorage.getItem("token");

        if (!token) {
            return;
        }

        event.preventDefault();

        try {
            const response = await fetch(openUrl, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || "تعذر فتح الملف");
            }

            const pdfBlob = await response.blob();
            const blobUrl = URL.createObjectURL(pdfBlob);
            window.open(blobUrl, "_blank", "noopener,noreferrer");

            setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        } catch (error) {
            console.error("Error opening file:", error);
            alert(error.message || "حدث خطأ أثناء فتح الملف.");
        }
    }

    // ====================================================
    // دالة حذف ملف PDF من الباك إند وتحديث الواجهة
    // ====================================================
    async function deleteUserPdfFile(file, deleteBtn) {
        const confirmDelete = confirm(`هل أنت متأكد من حذف الملف "${file.fileName}"؟`);
        if (!confirmDelete) return;

        const deleteUrl = buildDeleteFileUrl(file);
        const token = localStorage.getItem("token");

        const headers = {};
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        const originalText = deleteBtn.textContent;
        deleteBtn.disabled = true;
        deleteBtn.textContent = "جاري الحذف...";

        try {
            const response = await fetch(deleteUrl, {
                method: "DELETE",
                headers
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(result.message || "فشل حذف الملف");
            }

            alert("تم حذف الملف بنجاح 🗑️");
            await loadUserProfile();
        } catch (error) {
            console.error("Error deleting file:", error);
            alert(error.message || "حدث خطأ أثناء حذف الملف.");
            deleteBtn.disabled = false;
            deleteBtn.textContent = originalText;
        }
    }

    // ====================================================
    // الوظيفة الأولى: جلب بيانات المستخدم وملفاته واسمه وعرضها
    // ====================================================
    async function loadUserProfile() {
        try {
            const response = await fetch(`${API_BASE}/get_user_profile/${userId}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${localStorage.getItem("token") || ""}`
                }
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "فشل في جلب بيانات المستخدم");
            }

            if (result.status === "success") {
                const userData = result.data;

                if (usernameDisplay) {
                    usernameDisplay.textContent = userData.username;
                }

                if (userData.pdfs && userData.pdfs.length > 0) {
                    filesListContainer.innerHTML = "";

                    userData.pdfs.forEach((file) => {
                        const fileItem = document.createElement("div");
                        fileItem.className = "file-item";

                        const uploadDate = file.Uploaddata
                            ? new Date(file.Uploaddata).toLocaleDateString("ar-EG")
                            : "";

                        const openUrl = buildOpenFileUrl(file);

                        fileItem.innerHTML = `
                            <div class="file-details">
                                <span class="file-icon">📑</span>
                                <div>
                                    <h4 class="file-title">${file.fileName}</h4>
                                    <span class="file-date">${uploadDate ? `تم الرفع: ${uploadDate}` : ""}</span>
                                </div>
                            </div>
                            <div class="file-actions">
                                <a href="${openUrl}" target="_blank" rel="noopener noreferrer" class="view-btn">فتح الملف</a>
                                <button type="button" class="delete-btn">حذف</button>
                            </div>
                        `;

                        const viewBtn = fileItem.querySelector(".view-btn");
                        viewBtn.addEventListener("click", (e) => openUserPdfFile(file, e));

                        const deleteBtn = fileItem.querySelector(".delete-btn");
                        deleteBtn.addEventListener("click", () => deleteUserPdfFile(file, deleteBtn));

                        filesListContainer.appendChild(fileItem);
                    });
                } else {
                    filesListContainer.innerHTML = '<p class="subtitle" style="text-align: center;">لا توجد ملفات مرفوعة حتى الآن</p>';
                }
            }
        } catch (error) {
            console.error("Error fetching user profile:", error);
            filesListContainer.innerHTML = '<p class="subtitle" style="text-align: center;">تعذر تحميل الملفات</p>';
        }
    }

    // ====================================================
    // تحديث اسم الملف عند اختياره
    // ====================================================
    if (fileInput) {
        fileInput.addEventListener("change", (e) => {
            const fileName = e.target.files[0] ? e.target.files[0].name : "اضغط هنا لاختيار ملف PDF";
            if (uploadText) {
                uploadText.textContent = fileName;
            }
        });
    }

    // ====================================================
    // الوظيفة الثانية: رفع ملف PDF وإرساله إلى الباك إند
    // ====================================================
    if (uploadForm) {
        uploadForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const file = fileInput.files[0];
            if (!file) {
                alert("الرجاء اختيار ملف PDF أولاً!");
                return;
            }

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.style.opacity = "0.7";
                submitBtn.textContent = "جاري الرفع...";
            }

            const formData = new FormData();
            formData.append("UserId", userId);
            formData.append("file", file);

            try {
                const response = await fetch(`${API_BASE}/Upload_User`, {
                    method: "POST",
                    body: formData
                });

                const result = await response.json();

                if (response.ok && (result.status === "succees" || result.status === "success")) {
                    alert("تم رفع الملف بنجاح! 🎉");

                    fileInput.value = "";
                    if (uploadText) {
                        uploadText.textContent = "اضغط هنا لاختيار ملف PDF";
                    }

                    await loadUserProfile();
                } else {
                    alert(result.message || "فشل رفع الملف، حاول مرة أخرى.");
                }
            } catch (error) {
                console.error("Error uploading file:", error);
                alert("حدث خطأ في الاتصال بالخادم.");
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.style.opacity = "1";
                    submitBtn.textContent = "رفع الملف الآن";
                }
            }
        });
    }

    // تشغيل دالة جلب البيانات عند فتح الصفحة
    loadUserProfile();
});