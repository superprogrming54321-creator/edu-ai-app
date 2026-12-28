
document.addEventListener("DOMContentLoaded", () => {
    const API_BASE = "/api/users";
    const usernameBox = document.getElementById("username-box");
    const chatMessages = document.getElementById("chat-messages");
    const composerForm = document.querySelector(".chat-composer");
    const questionInput = document.getElementById("ai-question-input");
    const sendBtn = composerForm ? composerForm.querySelector("button[type='submit']") : null;

    const savedName = (localStorage.getItem("username") || "").trim();
    if (usernameBox && savedName) {
        usernameBox.textContent = savedName;
    }

    async function loadUserName() {
        const userId = (localStorage.getItem("userId") || "").trim();
        if (!userId || !usernameBox) return;

        try {
            const res = await fetch(`${API_BASE}/get_user_profile/${encodeURIComponent(userId)}`);
            const data = await res.json().catch(() => ({}));
            const user = data.data || data.user || data;
            const name = (user.User_name || user.username || "").trim();
            if (name) {
                usernameBox.textContent = name;
            }
        } catch (err) {
            console.error("Error loading profile name:", err);
        }
    }

    function appendMessage(role, label, text) {
        if (!chatMessages) return;

        const row = document.createElement("div");
        row.className = `message-row ${role === "user" ? "user-row" : "ai-row"}`;

        const avatar = document.createElement("div");
        avatar.className = `avatar ${role === "user" ? "user-avatar" : "ai-avatar"}`;
        avatar.textContent = label;

        const bubble = document.createElement("div");
        bubble.className = `message-bubble ${role === "user" ? "user-bubble" : "ai-bubble"}`;

        const p = document.createElement("p");
        p.textContent = text;
        bubble.appendChild(p);

        row.appendChild(avatar);
        row.appendChild(bubble);
        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    if (composerForm && questionInput) {
        composerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const question = questionInput.value.trim();
            if (!question) return;

            appendMessage("user", "أنت", question);
            questionInput.value = "";
            if (sendBtn) sendBtn.disabled = true;

            try {
                const res = await fetch(`${API_BASE}/ask_ai`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ question })
                });

                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(data.message || "تعذر الحصول على إجابة");
                }

                appendMessage("ai", "AI", data.answer || "لا توجد إجابة.");
            } catch (err) {
                appendMessage("ai", "AI", err.message || "حدث خطأ أثناء الاتصال بالمساعد الذكي.");
            } finally {
                if (sendBtn) sendBtn.disabled = false;
            }
        });
    }

    loadUserName();
});
