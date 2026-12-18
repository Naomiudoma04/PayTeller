const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

exports.authenticate = async (req, res, next) => {
    try {
        const auth = req.headers.authorization;

        if (!auth) {
            return res.status(401).json({
                message: "Auth not Found"
            });
        }

        const token = auth.split(' ')[1];

        if (!token || !auth.startsWith('Bearer ')) {
            return res.status(401).json({
                message: "Invalid authorization format"
            });
        }

        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

        const user = await userModel.findById(decodedToken.id);

        if (!user) {
            return res.status(401).json({
                message: "Auth Failed: User not Found"
            });
        }

        req.user = { ...decodedToken, _id: user._id };
        next();

    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({
                message: 'Session expired: please login to continue'
            });
        }

        res.status(500).json({
            message: error.message
        });
    }
};
