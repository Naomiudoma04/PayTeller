const userModel = require('../models/userModel');
const bcrypt = require('bcrypt');
const otpGenerator = require('otp-generator');
const sendEmail = require('../utils/email');
const jwt = require('jsonwebtoken');

const { signUpTemplate, resendOTP: resendOTPTemplate,forgotPassword: forgotPasswordTemplate} = require('../utils/emailTemplate');

const toTitleCase = (str) => {
    if (!str) return '';
    str = str.trim();
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};


// 1. Signup
exports.signup = async (req, res) => {
    try {
        const {firstName,lastName,email,phoneNumber,password,confirmPassword} = req.body;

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

        // Temporary token for the KYC step before login
        const signupToken = jwt.sign(
            {
                id: user._id,
                purpose: 'signup-kyc'
            },
            process.env.JWT_SECRET,
            { expiresIn: '30m' }
        );

        const fullName = `${user.firstName} ${user.lastName}`;

        const emailContent = {
            name: fullName,
            email: user.email,
            subject: 'PayTeller Email Verification',
            htmlContent: signUpTemplate(fullName, otp)
        };

        await sendEmail(emailContent);

        res.status(201).json({
            message: 'User created successfully. Please complete KYC.',
            signupToken,
            data: {
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                otpExpiresAt: user.otpExpiresAt,
                otp:user.otp
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// 2. Submit KYC
exports.submitKYC = async (req, res) => {
    try {
        const { dob, stateResidence,residentialAddress,bvn,nin,gender} = req.body;

        if (!dob || !stateResidence || !residentialAddress || !gender) {
            return res.status(400).json({
                message: 'All required KYC fields must be provided'
            });
        }

        // Require at least one identification number
        if (!bvn && !nin) {
            return res.status(400).json({
                message: 'Please provide either your NIN or BVN'
            });
        }

        if (!['Male', 'Female'].includes(gender)) {
            return res.status(400).json({
                message: 'Invalid gender'
            });
        }

        if (bvn && !/^\d{11}$/.test(bvn)) {
            return res.status(400).json({
                message: 'BVN must be exactly 11 digits'
            });
        }

        if (nin && !/^\d{11}$/.test(nin)) {
            return res.status(400).json({
                message: 'NIN must be exactly 11 digits'
            });
        }

        const user = await userModel.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.isVerified) {
            return res.status(400).json({
                message: 'This signup KYC step has already been completed'
            });
        }

        if (user.kycStatus === 'Approved') {
            return res.status(400).json({
                message: 'Your KYC has already been approved'
            });
        }

        user.dob = dob;
        user.stateResidence = stateResidence;
        user.residentialAddress = residentialAddress;
        user.gender = gender;

        if (bvn) {
            user.bvn = bvn;
        }

        if (nin) {
            user.nin = nin;
        }

        user.kycStatus = 'Pending';

        await user.save();

        res.status(200).json({
            message: 'KYC information submitted successfully',
            kycStatus: user.kycStatus
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// 3. Verify Signup OTP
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
        }).select('+nin +bvn');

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

        // Make sure KYC was submitted before email verification
        if (
            !user.dob ||!user.stateResidence ||!user.residentialAddress ||!user.gender ||(!user.nin && !user.bvn)
        ) {
            return res.status(400).json({
                message: 'Please complete your KYC before verifying your OTP'
            });
        }

        if (
            !user.otp || !user.otpExpiresAt || user.otp !== String(otp) ||user.otpExpiresAt < new Date()
        ) {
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
            message: 'Email verified successfully. You can now login.'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// 4. Resend Signup OTP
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


// 5. Login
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


// 6. Get KYC Status
exports.getKYCStatus = async (req, res) => {
    try {
        const user = await userModel.findById(
            req.user.id || req.user._id
        ).select('kycStatus dob stateResidence residentialAddress gender');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const submitted = !!(
            user.dob &&
            user.stateResidence &&
            user.residentialAddress &&
            user.gender
        );

        res.status(200).json({
            message: 'KYC status retrieved successfully',
            kycStatus: submitted ? user.kycStatus : 'Not Submitted'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// 7. Forgot Password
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


// 8. Verify Password Reset OTP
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

        if (
            !user.passwordResetOTP ||
            !user.passwordResetOTPExpiresAt ||
            user.passwordResetOTP !== String(otp) ||
            user.passwordResetOTPExpiresAt < new Date()
        ) {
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


// 9. Reset Password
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

        if (
            !user.isPasswordResetVerified ||
            !user.passwordResetOTPExpiresAt ||
            user.passwordResetOTPExpiresAt < new Date()
        ) {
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
