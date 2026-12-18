
const userModel = require('../models/userModel');
const bcrypt = require('bcrypt');
const otpGenerator = require('otp-generator');
const sendEmail = require('../utils/email');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const {
    signUpTemplate,
    resendOTP: resendOTPTemplate,
    forgotPassword: forgotPasswordTemplate
} = require('../utils/emailTemplate');

const toTitleCase = (str) => {
    if (!str) return '';
    str = str.trim();
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};


// Generate Account Number
const generateAccountNumber = async () => {
    let accountNumber;
    let existingAccount;

    do {
        accountNumber = String(
            crypto.randomInt(1000000000, 10000000000)
        );

        existingAccount = await userModel.findOne({
            accountNumber: accountNumber
        });

    } while (existingAccount);

    return accountNumber;
};


// 1. Signup
exports.signup = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            phoneNumber,
            password,
            confirmPassword
        } = req.body;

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

        const phoneExist = await userModel.findOne({
            phoneNumber
        });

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

        const accountNumber = await generateAccountNumber();

        const user = new userModel({
            firstName: toTitleCase(firstName),
            lastName: toTitleCase(lastName),
            email: email.toLowerCase(),
            phoneNumber,
            password: hashedPassword,
            accountNumber,
            otp,
            otpExpiresAt
        });

        await user.save();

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
                accountNumber: user.accountNumber,
                otpExpiresAt: user.otpExpiresAt
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                message: 'An account detail already exists. Please try again.'
            });
        }

        res.status(500).json({
            message: error.message
        });
    }
};


// 2. Submit KYC
exports.submitKYC = async (req, res) => {
    try {
        const { dob, stateResidence, residentialAddress, bvn, nin, gender } = req.body;

        if (!dob || !stateResidence || !residentialAddress || !gender) {
            return res.status(400).json({
                message: 'All required KYC fields must be provided'
            });
        }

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

        if (
            !user.dob ||
            !user.stateResidence ||
            !user.residentialAddress ||
            !user.gender ||
            (!user.nin && !user.bvn)
        ) {
            return res.status(400).json({
                message: 'Please complete your KYC before verifying your OTP'
            });
        }

        if (
            !user.otp ||
            !user.otpExpiresAt ||
            user.otp !== String(otp) ||
            user.otpExpiresAt < new Date()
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
                phoneNumber: user.phoneNumber,
                accountNumber: user.accountNumber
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
        ).select('kycStatus dob stateResidence residentialAddress gender +bvn +nin');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        const submitted = !!(
            user.dob &&
            user.stateResidence &&
            user.residentialAddress &&
            user.gender &&
            (user.bvn || user.nin)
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


// 10. Get One User (My Profile)
exports.getOne = async (req, res) => {
    try {
        const user = await userModel.findById(req.user.id)
            .select('firstName middleName lastName email phoneNumber accountNumber dob stateResidence residentialAddress gender status kycStatus wallet currency createdAt');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            message: 'User profile retrieved successfully',
            data: user
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// 11. Get All Users (Admin Only)
exports.getAll = async (req, res) => {
    try {
        const admin = await userModel.findById(req.user.id);

        if (!admin || admin.role !== 'Admin') {
            return res.status(403).json({
                message: 'Access denied. Admin only.'
            });
        }

        const users = await userModel.find()
            .select('firstName lastName email phoneNumber accountNumber role status kycStatus createdAt');

        res.status(200).json({
            message: 'All users retrieved successfully',
            totalUsers: users.length,
            data: users
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// 12. Update User Profile
exports.updateUser = async (req, res) => {
    try {
        const { firstName, middleName, lastName, phoneNumber } = req.body;

        const updates = {};

        if (firstName !== undefined) {
            updates.firstName = toTitleCase(firstName);
        }

        if (middleName !== undefined) {
            updates.middleName = toTitleCase(middleName);
        }

        if (lastName !== undefined) {
            updates.lastName = toTitleCase(lastName);
        }

        if (phoneNumber !== undefined) {
            updates.phoneNumber = phoneNumber;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: 'Please provide at least one field to update'
            });
        }

        const user = await userModel.findByIdAndUpdate(
            req.user.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        ).select('firstName middleName lastName email phoneNumber');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            message: 'Profile updated successfully',
            data: user
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                message: 'Phone number already exists'
            });
        }

        res.status(500).json({
            message: error.message
        });
    }
};


// 13. Delete User (Soft Delete)
exports.deleteUser = async (req, res) => {
    try {
        const user = await userModel.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.status === 'Deleted') {
            return res.status(400).json({
                message: 'Account has already been deleted'
            });
        }

        user.status = 'Deleted';

        await user.save();

        res.status(200).json({
            message: 'Account deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
