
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

    // Wallet
    wallet: {
        type: Number,
        required: true,
        default: 0
    },
    currency: {
        type: String,
        required: true,
        default: 'NGN'
    },

    // BVN
    bvn: {
        type: String,
        trim: true,
        match: [/^\d{11}$/, 'BVN must be exactly 11 digits'],
        select: false,
        required: false
    },

    // NIN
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

    // Means of Identification
    meansOfIdentification: {
        type: [
            {
                idType: {
                    type: String,
                    enum: ['NIN_SLIP', 'VOTERS_CARD', 'DRIVERS_LICENSE', 'PASSPORT'],
                    required: true
                },
                imageUrl: {
                    type: String,
                    required: true
                },
                imageId: {
                    type: String,
                    required: true
                },
                status: {
                    type: String,
                    enum: ['PENDING', 'APPROVED', 'REJECTED'],
                    default: 'PENDING'
                },
                uploadedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],
        default: []
    },

    // Documents
    documents: {
        type: [
            {
                docType: {
                    type: String,
                    enum: ['UTILITY_BILL', 'BANK_STATEMENT', 'CAC_CERT', 'OTHER'],
                    required: true
                },
                imageUrl: {
                    type: String,
                    required: true
                },
                imageId: {
                    type: String,
                    required: true
                },
                status: {
                    type: String,
                    enum: ['PENDING', 'APPROVED', 'REJECTED'],
                    default: 'PENDING'
                },
                uploadedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ],
        default: []
    },

    // Email Verification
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

    // Password Reset
    passwordResetOTP: {
        type: String,
         
    },
    passwordResetOTPExpiresAt: {
        type: Date,
         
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

// table name in SQL = collection here
// column in SQL = fields here
// records in SQL = documents here

module.exports = userModel;
