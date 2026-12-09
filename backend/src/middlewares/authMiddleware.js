import jwt from 'jsonwebtoken';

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
