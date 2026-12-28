//teleport the tool 
const AppError = require('../errorrhanding/export.js')
const review = require('../data/modules/review.js'); // تأكد من مسار نموذج الـ review لديك
const nodemailer = require('nodemailer');

exports.sendfeedback = async (req, res, next) => {
    try {
        const { User_name, email, message } = req.body;  //take the main data

        // if not username or email or message not found
        if (!User_name || !email || !message) {
            return next(new AppError(400, 'البيانات غير مكتملة، يرجى ملء جميع الحقول'));//show the error
        }

        // save the feedback in database
        const new_review = new review({
            User_name: User_name,
            email: email,
            message: message
        });
        await new_review.save();//d not the tansform then save the data

        // form html
        const html = `
        <div style="font-family: 'Cairo', Arial, sans-serif; direction: rtl; padding: 20px; background-color: #f4f7f6; border-radius: 10px;">
            <h2 style="color: #6c5ce7; border-bottom: 2px solid #6c5ce7; padding-bottom: 10px;">رسالة ملاحظات جديدة من المستخدمين</h2>
            <p><strong>اسم المستخدم:</strong> ${User_name}</p>
            <p><strong>البريد الإلكتروني:</strong> ${email}</p>
            <div style="background: #ffffff; padding: 15px; border-radius: 8px; margin-top: 15px; border: 1px solid #ddd;">
                <p style="margin: 0; color: #333;"><strong>الرسالة:</strong></p>
                <p style="color: #555; white-space: pre-line;">${message}</p>
            </div>
            <p style="font-size: 12px; color: #888; margin-top: 20px;">تم إرسال هذه الرسالة عبر نظام الملاحظات في المنصة التعليمية.</p>
        </div>
        `;

        // ready the email to transform the email
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER, //user in env
                pass: process.env.EMAIL_PASS  //app password
            }
        });

        // send the feedback to admin
        await transporter.sendMail({
            from: `"${User_name}" <${email}>`,
            to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER, // البريد الذي ستستقبل عليه الرسائل
            subject: `رسالة جديدة من ${User_name} عبر منصة التعليم`,
            html: html
        });

        //response the answer to front end
        res.status(200).json({
            status: 'success',
            message: 'تم إرسال ملاحظتك بنجاح، شكراً لك!'
        });

    } catch (err) {
        next(err); // show the error 
    }//fail
};