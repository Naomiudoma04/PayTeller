const jwt = require('jsonwebtoken');

exports.signupAuth = async (req, res, next) => {
    try {
        const auth = req.headers.authorization;

        if (!auth || !auth.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Signup token not found'
            });
        }

        const token = auth.split(' ')[1];

        const decodedToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decodedToken.purpose !== 'signup-kyc') {
            return res.status(401).json({
                message: 'Invalid signup token'
            });
        }

        req.user = decodedToken;
        next();

    } catch (error) {
        return res.status(401).json({
            message: 'Signup session expired. Please signup again.'
        });
    }
};
