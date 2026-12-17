import jwt from 'jsonwebtoken';
import { findUserById } from '../models/userModel.js';

export function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            status: 'fail',
            message: 'Authorization header missing or invalid', 
        });
    }

    const token = authHeader.split(' ')[1];
    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch(err){
        return res.status(401).json({
            status: 'fail',
            message: 'Invalid or expired token',
        });
    }
}

export function authorizeRoles(...allowedRoles){
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)){
            return res.status(403).json({
                status: 'fail',
                message: 'You do not have permission to perform this action',
            });
        }
        next();
    };
}

// Token berlaku sampai 7 hari, jadi peran, cabang, dan status akun dibaca ulang dari database.
// Akun yang dinonaktifkan atau dipindah cabang langsung kena tanpa menunggu tokennya habis.
export async function loadAccount(req, res, next) {
    const account = await findUserById(req.user.id_user);
    if (account?.status !== 'active') {
        return res.status(403).json({
            status: 'fail',
            message: 'Akun Anda tidak aktif. Hubungi Admin Pusat.',
        });
    }

    req.user = account;
    next();
}

export function requireStore(req, res, next) {
    if (!req.user.id_store) {
        return res.status(403).json({
            status: 'fail',
            message: 'Akun ini belum terhubung ke cabang. Minta Admin Pusat mengaturnya.',
        });
    }
    next();
}
