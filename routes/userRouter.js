const express = require('express');
const router = express.Router();

const { authenticate } = require('../middleware/auth');

const {signup,verifyOTP,resendOTP,login,forgotPassword,verifyPasswordResetOTP,resetPassword} = require('../controllers/userController');

router.post('/signup', signup);
router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/verify-password-reset-otp', verifyPasswordResetOTP);
router.post('/reset-password', resetPassword);

// // KYC
// router.post('/submit-kyc', authenticate, submitKYC);
// router.post('/approve-kyc', authenticate, approveKYC);
// router.post('/reject-kyc', authenticate, rejectKYC);

module.exports = router;
