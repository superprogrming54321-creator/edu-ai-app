//the function to connect ai with page 
//========================================
//teleport the tools
const { AppError } = require('../errorrhanding/export.js');
//the function
exports.ask_ai = async (req, res, next) => {
    try {
        const question = (req.body && req.body.question ? String(req.body.question) : '').trim();
        if (!question) {
            return next(new AppError(400, 'يرجى كتابة سؤال أولاً'));
        }

        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            return next(new AppError(500, 'مفتاح GROQ_API_KEY غير مضبوط في ملف .env'));
        }

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-120b',
                messages: [
                    { role: 'user', content: question }
                ]
            })
        });

        const data = await response.json();
        if (!response.ok) {
            return next(new AppError(response.status, data?.error?.message || 'فشل طلب الذكاء الاصطناعي'));
        }

        const answer = data?.choices?.[0]?.message?.content || 'لم يتم استلام إجابة.';
        return res.status(200).json({
            status: 'success',
            answer
        });
    } catch (err) {
        next(err);
    }
};