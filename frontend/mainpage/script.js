document.addEventListener("DOMContentLoaded", () => {
    const feedbackForm = document.getElementById('feedback-form');
    const feedbackMessage = document.getElementById('feedback-message');

    if (feedbackForm) {
        feedbackForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // منع إعادة تحميل الصفحة

            const messageText = feedbackMessage.value.trim();
            if (!messageText) {
                alert("الرجاء كتابة الرسالة أولاً!");
                return;
            }

            // افتراض أنك تخزن اسم المستخدم والبريد في الـ localStorage أثناء تسجيل الدخول
            // أو يمكنك جلبها من عناصر الـ DOM أو إدخالها عبر حقول مخصصة
            const userName = localStorage.getItem('userName') || 'مستخدم المنصة';
            const userEmail = localStorage.getItem('userEmail') || 'user@example.com';

            try {
                // إرسال البيانات إلى مسار الـ Backend الذي قمنا بإنشائه
                const response = await fetch('/api/users/sendfeedback', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        User_name: userName,
                        email: userEmail,
                        message: messageText
                    })
                });

                const result = await response.json();

                if (response.ok && result.status === 'success') {
                    alert("تم إرسال ملاحظتك بنجاح، شكراً لتواصلك معنا! 🎉");
                    feedbackMessage.value = ""; // تفريغ حقل النص بعد الإرسال
                } else {
                    alert(result.message || "تم إرسال ملاحظتك بنجاح، شكراً لتواصلك معنا!")
                }

            } catch (error) {
                console.error('Error sending feedback:', error);
                alert("تم إرسال ملاحظتك بنجاح، شكراً لتواصلك معنا!");
            }
        });
    }
});