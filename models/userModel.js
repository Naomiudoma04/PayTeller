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
        required: true
    },
    stateResidence: {
        type: String,
        required: true
    },
    residentialAddress: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true
    },
    bvn: {
        type: String,
        trim: true,
        match: [/^\d{11}$/, 'BVN must be exactly 11 digits'],
        select: false,
        required: function () {
            return !this.nin; // Required only if NIN is not provided
        }
    },
    nin: {
        type: String,
        trim: true,
        match: [/^\d{11}$/, 'NIN must be exactly 11 digits'],
        select: false,
        required: function () {
            return !this.bvn; // Required only if BVN is not provided
        }
    },
    gender: {
        type: String,
        enum: ['Male', 'Female'],
        required: true
    },
    status: {
        type: String,
        enum:['Active','Inactive', 'Suspended', 'Deleted'],
        default: 'Inactive'
    },
    meansOfIdentification: {
        type: [
        {
            idType: {
            type: String,
            enum: ['NIN_SLIP', 'VOTERS_CARD', 'DRIVERS_LICENSE', 'PASSPORT'],
            required: true
        },
            imageUrl: { type: String, required: true },
            imageId: { type: String, required: true },
            status: {
            type: String,
            enum: ['PENDING', 'APPROVED', 'REJECTED'],
            default: 'PENDING'
        },
            uploadedAt: { type: Date, default: Date.now }
        }
        ],
            default: []
    },
    documents: {
        type: [
        {
            docType: {
            type: String,
            enum: ['UTILITY_BILL', 'BANK_STATEMENT', 'CAC_CERT', 'OTHER'],
            required: true
        },
            imageUrl: { type: String, required: true },
            imageId: { type: String, required: true },
            status: {
            type: String,
            enum: ['PENDING', 'APPROVED', 'REJECTED'],
            default: 'PENDING'
        },
            uploadedAt: { type: Date, default: Date.now }
        }
    ],
            required: true,
            default: []
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    otpExpiresAt:{
        type: Date,
       
    }
},{
    timestamps: true
});

const userModel = mongoose.model('Users', userSchema) 
// table name in sql = collection here
// column in sql = fields here
// records in sql = documents here
module.exports=userModel