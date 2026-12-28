const USERS = require('../data/modules/user.js');
const { AppError } = require('../errorrhanding/export.js');

const authorizeRole = (...allowedRoles) => {
    return async (req, res, next) => {
        try {
            const userId =
                (req.user && (req.user._id || req.user.id)) ||
                (req.body && (req.body.userId || req.body.UserId)) ||
                (req.query && req.query.userId);

            if (!userId) {
                return next(new AppError(401, 'يرجى تحديد هوية الحساب أولاً'));
            }

            const user = await USERS.findById(userId).select('role status');
            if (!user) {
                return next(new AppError(404, 'المستخدم غير موجود'));
            }

            if (user.status === 'block') {
                return next(new AppError(403, 'هذا الحساب محظور حالياً'));
            }

            if (!allowedRoles.includes(user.role)) {
                return next(new AppError(403, 'ليس لديك صلاحية للوصول إلى هذا المسار'));
            }

            req.accountRole = user.role;
            next();
        } catch (err) {
            next(err);
        }
    };
};

exports.authorizeRole = authorizeRole;
exports.permissions = authorizeRole('admin');
exports.ensureAdmin = authorizeRole('admin');
exports.ensureUser = authorizeRole('user', 'admin');