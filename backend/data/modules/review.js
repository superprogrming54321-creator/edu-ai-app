const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    User_name: {
        type: String,
        required: [true, 'اسم المستخدم مطلوب'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'البريد الإلكتروني مطلوب'],
        trim: true,
        lowercase: true
    },
    message: {
        type: String,
        required: [true, 'محتوى الرسالة مطلوب']
    },
    createdAt: {
        type: Date,
        default: Date.now // لتسجيل وقت إرسال الملاحظة تلقائياً
    }
});

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;