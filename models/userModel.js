
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true
    },
    middleName: {
        type: String,
        required: false
    },
    lastName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    dob: {
        type: String,
        required: false
    },
    stateResidence: {
        type: String,
        required: false
    },
    residentialAddress: {
        type: String,
        required: false
    },
    password: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true,
        unique: true
    },
    wallet: {
        type: Number,
        required: true,
        default: 0
    },
    walletBalance: {
        type: Number,
        default: function () {
            return Math.round((this.wallet || 0) * 100);
        }
    },
    currency: {
        type: String,
        required: true,
        default: 'NGN'
    },
    bvn: {
        type: String,
        trim: true,
        match: [/^\d{11}$/, 'BVN must be exactly 11 digits'],
        select: false,
        required: false
    },
    nin: {
        type: String,
        trim: true,
        match: [/^\d{11}$/, 'NIN must be exactly 11 digits'],
        select: false,
        required: false
    },

    gender: {
        type: String,
        enum: ['Male', 'Female'],
        required: false
    },

    status: {
        type: String,
        enum: ['Active', 'Inactive', 'Suspended', 'Deleted'],
        default: 'Inactive'
    },
    role: {
        type: String,
        enum: ['User', 'Admin'],
        default: 'User'
    },

    // KYC Status
    kycStatus: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending'
    },
    virtualAccount: {
        bankName: { 
            type: String, 
            trim: true 
        }, 
        accountNumber: { 
            type: String, 
            trim: true 
        },  
        accountName: { 
            type: String, 
            trim: true
         },  
        accountReference: { 
            type: String, 
            trim: true, 
            index: true 
        }
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    otp: {
        type: String
    },
    otpExpiresAt: {
        type: Date
    },
    passwordResetOTP: {
        type: String
    },
    passwordResetOTPExpiresAt: {
        type: Date
    },
    isPasswordResetVerified: {
        type: Boolean,
        default: false
    },
    // Transaction PIN
    transactionPin: {
        type: String,
        select: false
    }

}, {
    timestamps: true
});

const userModel = mongoose.model('Users', userSchema);

module.exports = userModel;
