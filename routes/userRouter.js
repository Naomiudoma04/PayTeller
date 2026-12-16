const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const { signupAuth } = require('../middleware/signupAuth');


const {signup,submitKYC,verifyOTP,resendOTP,login, getKYCStatus,forgotPassword,verifyPasswordResetOTP,resetPassword
} = require('../controllers/userController');

// 1. Signup
router.post('/signup', signup);

// 2. Submit KYC
router.post('/submit-kyc', signupAuth, submitKYC);

// 3. Verify OTP
router.post('/verify-otp', verifyOTP);

// 4. Resend OTP
router.post('/resend-otp', resendOTP);

// 5. Login
router.post('/login', login);

// 6. Get KYC Status
router.get('/kyc-status', authenticate, getKYCStatus);

// 7. Forgot Password
router.post('/forgot-password', forgotPassword);

// 8. Verify Password Reset OTP
router.post('/verify-password-reset-otp', verifyPasswordResetOTP);

// 9. Reset Password
router.post('/reset-password', resetPassword);

module.exports = router;
