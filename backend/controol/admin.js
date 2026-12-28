const mongoose = require('mongoose');
const USERS = require('../data/modules/user.js');
const { AppError } = require('../errorrhanding/export.js');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadsDir = path.resolve(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

async function removeFileSafely(filePath) {
    if (!filePath) return;
    await fs.promises.unlink(filePath).catch(() => {});
}

async function isRealPdfFile(filePath) {
    let handle;
    try {
        handle = await fs.promises.open(filePath, 'r');
        const buffer = Buffer.alloc(5);
        const { bytesRead } = await handle.read(buffer, 0, 5, 0);
        return bytesRead === 5 && buffer.toString('utf8') === '%PDF-';
    } catch {
        return false;
    } finally {
        if (handle) {
            await handle.close().catch(() => {});
        }
    }
}

function extractActorId(req) {
    return (
        (req.user && (req.user._id || req.user.id)) ||
        (req.body && (req.body.adminId || req.body.userId || req.body.UserId)) ||
        (req.query && (req.query.adminId || req.query.userId)) ||
        null
    );
}

// التحقق من أن المنفّذ يملك دور admin وحالته غير محظورة
async function verifyAdminActor(req) {
    const actorId = extractActorId(req);

    if (req.accountRole === 'admin' && !actorId) {
        return true;
    }

    if (!actorId || !mongoose.Types.ObjectId.isValid(actorId)) {
        return false;
    }

    const adminUser = await USERS.findById(actorId).select('role status');
    if (!adminUser) {
        return false;
    }

    if (adminUser.status === 'block' || adminUser.role !== 'admin') {
        return false;
    }

    req.accountRole = adminUser.role;
    req.adminActorId = String(adminUser._id);
    return true;
}

// ====================================================
// 1- جلب جميع حسابات المستخدمين (للأدمن فقط)
// ====================================================
exports.get_user_accountes = async (req, res, next) => {
    try {
        const isAdmin = await verifyAdminActor(req);
        if (!isAdmin) {
            return next(new AppError(403, 'هذا الإجراء متاح لحسابات الأدمن فقط'));
        }

        const users = await USERS.find()
            .select("-password")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            status: "success",
            count: users.length,
            data: users
        });
    } catch (err) {
        next(err);
    }
};

// ====================================================
// 2- حظر أو فك حظر حساب مستخدم (للأدمن فقط)
// ====================================================
exports.blockorunblockuser = async (req, res, next) => {
    try {
        const isAdmin = await verifyAdminActor(req);
        if (!isAdmin) {
            return next(new AppError(403, 'هذا الإجراء متاح لحسابات الأدمن فقط'));
        }

        const { userId } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return next(new AppError(400, 'معرف المستخدم غير صالح'));
        }

        if (!['block', 'unblock'].includes(status)) {
            return next(new AppError(400, 'القيمة يجب أن تكون block أو unblock فقط'));
        }

        const user = await USERS.findByIdAndUpdate(
            userId,
            { status },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return next(new AppError(404, 'المستخدم غير موجود'));
        }

        return res.status(200).json({
            status: 'success',
            message: status === 'block' ? 'تم حظر الحساب بنجاح' : 'تم فك حظر الحساب بنجاح',
            data: user
        });
    } catch (err) {
        next(err);
    }
};

// ====================================================
// 3- رفع ملفات PDF بواسطة الأدمن مع بادئة admin_
// ====================================================
const adminStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1e9)}`;
        const safeOriginalName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
        cb(null, `admin_${uniqueSuffix}_${safeOriginalName}`);
    }
});

const pdfOnlyFilter = (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new AppError(400, 'يُسمح برفع ملفات PDF فقط'));
    }
};

const AdminUploadMiddleware = multer({
    storage: adminStorage,
    fileFilter: pdfOnlyFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

exports.Admin_Upload = [
    AdminUploadMiddleware.single('file'),
    async (req, res, next) => {
        try {
            const isAdmin = await verifyAdminActor(req);
            if (!isAdmin) {
                if (req.file) {
                    await removeFileSafely(req.file.path);
                }
                return next(new AppError(403, 'هذا الإجراء متاح لحسابات الأدمن فقط'));
            }

            if (!req.file) {
                return next(new AppError(400, 'لم يتم اختيار ملف PDF'));
            }

            const validPdf = await isRealPdfFile(req.file.path);
            if (!validPdf) {
                await removeFileSafely(req.file.path);
                return next(new AppError(400, 'الملف المرفوع ليس ملف PDF صالحاً'));
            }

            const actorId = extractActorId(req) || req.adminActorId;
            const targetUserId = (req.body && req.body.UserId) || actorId;

            if (!targetUserId) {
                await removeFileSafely(req.file.path);
                return next(new AppError(400, 'معرف الحساب المستهدف (UserId) مطلوب'));
            }

            if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
                await removeFileSafely(req.file.path);
                return next(new AppError(400, 'معرف الحساب المستهدف غير صالح'));
            }

            const relativeFilePath = path.join('uploads', req.file.filename).replace(/\\/g, '/');

            const updatedUser = await USERS.findByIdAndUpdate(
                targetUserId,
                {
                    $push: {
                        pdfs: {
                            fileName: req.file.originalname,
                            filePath: relativeFilePath,
                            uploadedBy: 'admin',
                            Uploaddata: new Date()
                        }
                    }
                },
                { new: true }
            ).select('-password');

            if (!updatedUser) {
                await removeFileSafely(req.file.path);
                return next(new AppError(404, 'الحساب المستهدف غير موجود'));
            }

            return res.status(200).json({
                status: 'success',
                message: 'تم رفع ملف الأدمن بنجاح',
                storedFileName: req.file.filename,
                filePath: relativeFilePath,
                data: updatedUser
            });
        } catch (err) {
            if (req.file) {
                await removeFileSafely(req.file.path);
            }
            next(err);
        }
    }
];