document.addEventListener("DOMContentLoaded", () => {
    const API_BASE = "/api/users";

    const welcomeUserEl = document.getElementById("welcome-user");
    const welcomeHeadingEl = document.getElementById("welcome-heading");
    const listEl = document.getElementById("admin-summaries-list");

    const savedName = (localStorage.getItem("username") || "").trim();
    const initialName = savedName || "طالبنا العزيز";

    function setGreeting(name) {
        const cleanName = (name || initialName).trim() || "طالبنا العزيز";
        if (welcomeUserEl) {
            welcomeUserEl.textContent = `أهلاً بك، ${cleanName}`;
        }
        if (welcomeHeadingEl) {
            welcomeHeadingEl.textContent = `أهلاً بك، ${cleanName}`;
        }
    }

    setGreeting(initialName);

    // استخراج اسم الملف سواء كان في fileName أو filePath
    function extractFileName(item) {
        if (!item) return "";
        if (item.fileName && String(item.fileName).startsWith("admin_")) {
            return String(item.fileName);
        }
        const rawPath = String(item.filePath || item.fileName || "").replace(/\\/g, "/");
        const parts = rawPath.split("/");
        return parts[parts.length - 1] || "";
    }

    // إظهار الملفات التي تبدأ بـ admin_ فقط
    function isAdminPrefixFile(item) {
        const fileName = extractFileName(item);
        const rawPath = String(item?.filePath || "").replace(/\\/g, "/");
        const pathHasAdminFile = rawPath.split("/").some((part) => part.startsWith("admin_"));
        return fileName.startsWith("admin_") || pathHasAdminFile;
    }

    // فتح الملف عبر مسار Open_files
    function getOpenFileUrl(item) {
        const fileName = extractFileName(item);
        return `${API_BASE}/Open_files/${encodeURIComponent(fileName)}`;
    }

    function renderAdminFiles(pdfs) {
        if (!listEl) return;

        const adminFiles = (Array.isArray(pdfs) ? pdfs : []).filter(isAdminPrefixFile);

        if (!adminFiles.length) {
            listEl.innerHTML =
                '<p class="section-sub" style="text-align: center;">لا توجد ملفات تبدأ بـ admin_ حالياً</p>';
            return;
        }

        listEl.innerHTML = "";

        adminFiles.forEach((item) => {
            const fileName = extractFileName(item) || item.fileName || "ملف PDF";
            const openUrl = getOpenFileUrl(item);

            const row = document.createElement("div");
            row.className = "summary-item";

            const info = document.createElement("div");
            info.className = "summary-info";

            const title = document.createElement("span");
            title.className = "summary-title";
            title.textContent = fileName;

            const badge = document.createElement("span");
            badge.className = "admin-badge";
            badge.textContent = "admin_";

            info.appendChild(title);
            info.appendChild(badge);

            const link = document.createElement("a");
            link.className = "open-btn";
            link.href = openUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "فتح الملف";

            row.appendChild(info);
            row.appendChild(link);
            listEl.appendChild(row);
        });
    }

    // 1. قراءة بيانات المستخدم عبر get_user_profile
    async function fetchUserProfile() {
        const userId = (localStorage.getItem("userId") || "").trim();
        if (!userId) {
            renderAdminFiles([]);
            return;
        }

        try {
            const token = localStorage.getItem("token");
            const headers = {};
            if (token) {
                headers["Authorization"] = `Bearer ${token}`;
            }

            const response = await fetch(
                `${API_BASE}/get_user_profile/${encodeURIComponent(userId)}`,
                {
                    method: "GET",
                    headers
                }
            );

            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.message || "فشل جلب ملف المستخدم");
            }

            const userData = result.data || result.user || result;
            const userName = userData.User_name || userData.username || initialName;
            setGreeting(userName);

            const pdfsList = Array.isArray(userData.pdfs) ? userData.pdfs : [];
            renderAdminFiles(pdfsList);
        } catch (error) {
            console.error("Error reading user profile:", error);
            if (listEl) {
                listEl.innerHTML =
                    '<p class="section-sub" style="text-align: center;">تعذر تحميل ملفات المستخدم</p>';
            }
        }
    }

    fetchUserProfile();
});