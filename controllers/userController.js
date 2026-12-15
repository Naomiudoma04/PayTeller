const userModel = require('../models/userModel');
const bcrypt = require('bcrypt');
const otpGenerator = require('otp-generator');
const sendEmail = require('../utils/email');
const jwt = require('jsonwebtoken');

const { signUpTemplate,resendOTP: resendOTPTemplate,forgotPassword:forgotPasswordTemplate
} = require('../utils/emailTemplate');


const toTitleCase = (str) => {
    if (!str) return '';
    str = str.trim();
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};



// 1. Signup
exports.signup = async (req, res) => {
    try {
        const { firstName, lastName, email, phoneNumber, password, confirmPassword } = req.body;

        if (!firstName || !lastName || !email || !phoneNumber || !password || !confirmPassword) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: 'Password does not match'
            });
        }

        const existingUser = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(400).json({
                message: 'Email already exists'
            });
        }

        const phoneExist = await userModel.findOne({ phoneNumber });

        if (phoneExist) {
            return res.status(400).json({
                message: 'Phone number already exists'
            });
        }

        const saltRounds = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const otp = otpGenerator.generate(6, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
            digits: true
        });

        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const user = new userModel({
            firstName: toTitleCase(firstName),
            lastName: toTitleCase(lastName),
            email: email.toLowerCase(),
            phoneNumber,
            password: hashedPassword,
            otp,
            otpExpiresAt
        });

        await user.save();

        const fullName = `${user.firstName} ${user.lastName}`;

        const emailContent = {
            name: fullName,
            email: user.email,
            subject: 'PayTeller Email Verification',
            htmlContent: signUpTemplate(fullName, otp)
        };

        await sendEmail(emailContent);

        res.status(201).json({
            message: 'User created successfully. Please verify your email.',
            data: {
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                otpExpiresAt: user.otpExpiresAt
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



// 2. Verify Signup OTP
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                message: 'Email and OTP are required'
            });
        }

        const user = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.isVerified) {
            return res.status(400).json({
                message: 'User already verified'
            });
        }

        if (!user.otp || !user.otpExpiresAt ||
            user.otp !== String(otp) ||
            user.otpExpiresAt < new Date()) {
            return res.status(400).json({
                message: 'Invalid or expired OTP'
            });
        }

        user.isVerified = true;
        user.status = 'Active';
        user.otp = null;
        user.otpExpiresAt = null;

        await user.save();

        res.status(200).json({
            message: 'Email verified successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



// 3. Resend Signup OTP
exports.resendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: 'Email is required'
            });
        }

        const user = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.isVerified) {
            return res.status(400).json({
                message: 'User already verified'
            });
        }

        const otp = otpGenerator.generate(6, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
            digits: true
        });

        const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

        user.otp = otp;
        user.otpExpiresAt = otpExpiresAt;

        await user.save();

        const fullName = user.firstName + ' ' + user.lastName;

        const emailContent = {
            name: fullName,
            email: user.email,
            subject: 'PayTeller New Verification OTP',
            htmlContent: resendOTPTemplate(fullName, otp)
        };

        await sendEmail(emailContent);

        res.status(200).json({
            message: 'New OTP sent successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



// 4. Login
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const user = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: 'User does not exist'
            });
        }

        if (!user.isVerified) {
            return res.status(400).json({
                message: 'Please verify your email first'
            });
        }

        if (user.status !== 'Active') {
            return res.status(403).json({
                message: 'Your account is not active'
            });
        }

        const checkPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!checkPassword) {
            return res.status(400).json({
                message: 'Incorrect password'
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.status(200).json({
            message: 'Login successful',
            token,
            data: {
                fullName: user.firstName + ' ' + user.lastName,
                email: user.email,
                phoneNumber: user.phoneNumber
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



// 5. Forgot Password
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: 'Email is required'
            });
        }

        const user = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (!user.isVerified) {
            return res.status(400).json({
                message: 'Please verify your email first'
            });
        }

        const otp = otpGenerator.generate(6, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
            digits: true
        });

        const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

        user.passwordResetOTP = otp;
        user.passwordResetOTPExpiresAt = otpExpiresAt;
        user.isPasswordResetVerified = false;

        await user.save();

        const fullName = user.firstName + ' ' + user.lastName;

        const emailContent = {
            subject: 'PayTeller Password Reset',
            email: user.email,
            name: fullName,
            htmlContent: forgotPasswordTemplate(fullName, otp)
        };

        await sendEmail(emailContent);

        res.status(200).json({
            message: 'Password reset OTP sent successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



// 6. Verify Password Reset OTP
exports.verifyPasswordResetOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                message: 'Email and OTP are required'
            });
        }

        const user = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (!user.passwordResetOTP ||
            !user.passwordResetOTPExpiresAt ||
            user.passwordResetOTP !== String(otp) ||
            user.passwordResetOTPExpiresAt < new Date()) {
            return res.status(400).json({
                message: 'Invalid or expired OTP'
            });
        }

        user.isPasswordResetVerified = true;

        await user.save();

        res.status(200).json({
            message: 'Password reset OTP verified successfully. You can now reset your password.'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



// 7. Reset Password
exports.resetPassword = async (req, res) => {
    try {
        const { email, password, confirmPassword } = req.body;

        if (!email || !password || !confirmPassword) {
            return res.status(400).json({
                message: 'All fields are required'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                message: 'Password does not match'
            });
        }

        const user = await userModel.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (!user.isPasswordResetVerified ||
            !user.passwordResetOTPExpiresAt ||
            user.passwordResetOTPExpiresAt < new Date()) {
            return res.status(400).json({
                message: 'Please verify a valid password reset OTP first'
            });
        }

        const saltRounds = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        user.password = hashedPassword;
        user.passwordResetOTP = null;
        user.passwordResetOTPExpiresAt = null;
        user.isPasswordResetVerified = false;

        await user.save();

        res.status(200).json({
            message: 'Password reset successfully. Please login with your new password.'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};



