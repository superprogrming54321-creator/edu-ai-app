// استهداف نموذج التسجيل في صفحة الـ HTML
const signupForm = document.getElementById('signup-form');

// الاستماع لحدث الضغط على زر إنشاء الحساب
signupForm.addEventListener('submit', async function (e) {
    // منع إعادة تحميل الصفحة الافتراضية للنموذج
    e.preventDefault();

    // جمع البيانات من الحقول وإدخالها في كائن (Object) يطابق ما ينتظره الباك إند
    const userData = {
        User_name: document.getElementById('username-input').value.trim(),
        email: document.getElementById('email-input').value.trim(),
        phone: document.getElementById('phone-input').value.trim(),
        age: Number(document.getElementById('age-input').value),
        personality: document.getElementById('personality-input').value.trim(),
        password: document.getElementById('password-input').value
    };

    try {
        // إرسال البيانات عبر الـ Fetch إلى رابط الـ register على الباك إند
        const response = await fetch('/api/users/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const data = await response.json().catch(() => ({}));

        // التحقق من نجاح العملية (حسب الباك إند لديك)
        if (response.ok) {
            alert('تم إنشاء الحساب بنجاح! 🎉');

            // حفظ التوكن وبيانات المستخدم إن وجدت لاستخدامها في صفحة المستخدم والمحادثة
            if (data.token) {
                localStorage.setItem('authToken', data.token);
            }

            const user = data.data || data.user || {};
            const userId = user._id || user.id || data.userId;
            const username = user.User_name || user.username || userData.User_name;

            if (userId) {
                localStorage.setItem('userId', String(userId));
            }
            if (username) {
                localStorage.setItem('username', String(username));
            }

            // تفريغ حقول النموذج بعد النجاح
            signupForm.reset();

            // الانتقال إلى صفحة المستخدم (غيّر الاسم إذا كان ملفك باسم مختلف مثل userpage.html)
            window.location.href = '../userpage/index.html';
        } else {
            // إظهار رسالة الخطأ القادمة من الباك إند
            alert(data.message || 'حدث خطأ أثناء إنشاء الحساب.');
        }

    } catch (error) {
        console.error('Connection Error:', error);
        alert('تعذر الاتصال بالسيرفر. تأكد من تشغيل الباك إند وأن الـ CORS مفعل!');
    }
});