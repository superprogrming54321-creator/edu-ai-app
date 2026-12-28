document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const phoneInput = document.getElementById('phone-input');
    const passwordInput = document.getElementById('password-input');
    const submitBtn = document.getElementById('submit-btn');

    // عدّل مسار صفحة الأدمن إذا كان اسم الملف أو المجلد مختلفاً لديك
    const USER_PAGE_URL = '../mainpage/index.html';
    const ADMIN_PAGE_URL = '../admin/admin.html';

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log(">>> تم الضغط على زر تسجيل الدخول وبدء التنفيذ");

            const phone = phoneInput.value.trim();
            const password = passwordInput.value;

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'جاري التحقق...';
            }

            try {
                const response = await fetch('/api/users/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ phone, password })
                });

                const data = await response.json();
                console.log(">>> استجابة السيرفر:", data);

                if (!response.ok) {
                    throw new Error(data.message || 'بيانات الدخول غير صحيحة');
                }

                // استخراج الـ ID بأي شكل يرسله السيرفر
                const userId =
                    data.userId ||
                    data._id ||
                    data.id ||
                    (data.user ? (data.user._id || data.user.id) : null);

                if (!userId) {
                    alert("خطأ: السيرفر قام بتسجيل الدخول لكنه لم يرسل معرف المستخدم (userId)!");
                    return;
                }

                // استخراج الدور (role) وتوحيد صيغته
                const rawRole =
                    data.role ||
                    (data.user && data.user.role) ||
                    (data.data && data.data.role) ||
                    'user';
                const role = String(rawRole).toLowerCase().trim();

                const username =
                    data.User_name ||
                    data.username ||
                    (data.user && (data.user.User_name || data.user.username)) ||
                    '';

                // حفظ البيانات في المتصفح
                localStorage.setItem('userId', userId);
                localStorage.setItem('role', role);
                if (username) {
                    localStorage.setItem('username', username);
                }
                if (data.token) {
                    localStorage.setItem('token', data.token);
                }

                console.log(">>> تم حفظ الـ userId والدور بنجاح:", { userId, role });

                alert("تم تسجيل الدخول بنجاح! سيتم توجيهك الآن...");

                // التوجيه حسب الدور
                if (role === 'admin') {
                    window.location.href = '../adminpage/index.html';
                } else {
                    window.location.href = '../userpage/index.html';
                }

            } catch (error) {
                console.error('خطأ في عملية الدخول:', error);
                alert(error.message || 'حدث خطأ في الاتصال بالخادم.');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'دخول';
                }
            }
        });
    }
});