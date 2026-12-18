
const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');

// Import authentication
const { authenticate } = require('../middleware/auth');
const { signupAuth } = require('../middleware/signupAuth');

// Import validation
const {
    validate,
    signupSchema,
    submitKYCSchema,
    verifyOTPSchema,
    emailOnlySchema,
    loginSchema,
    forgotPasswordSchema,
    verifyPasswordResetOTPSchema,
    resetPasswordSchema,
    updateUserSchema
} = require('../validation/validation');

// 1. Signup
router.post('/signup', validate(signupSchema), userController.signup);

// 2. Submit KYC
// router.post('/submit-kyc', signupAuth, validate(submitKYCSchema), userController.submitKYC);

// 3. Verify Signup OTP
router.post('/verify-otp', validate(verifyOTPSchema), userController.verifyOTP);

// 4. Resend Signup OTP
router.post('/resend-otp', validate(emailOnlySchema), userController.resendOTP);

// 5. Login
router.post('/login', validate(loginSchema), userController.login);

// 6. Forgot Password
router.post('/forgot-password', validate(forgotPasswordSchema), userController.forgotPassword);

// 7. Verify Password Reset OTP
router.post('/verify-reset-otp', validate(verifyPasswordResetOTPSchema), userController.verifyPasswordResetOTP);

// 8. Reset Password
router.post('/reset-password', validate(resetPasswordSchema), userController.resetPassword);

// 9. Get KYC Status
router.get('/kyc-status', authenticate, userController.getKYCStatus);

// 10. Get One User
router.get('/profile', authenticate, userController.getOne);

// 11. Get All Users
router.get('/users', authenticate, userController.getAll);

// 12. Update User Profile
router.patch('/update-profile', authenticate, validate(updateUserSchema), userController.updateUser);

// 13. Delete User
router.delete('/delete-account', authenticate, userController.deleteUser);

module.exports = router;
