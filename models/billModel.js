const mongoose = require('mongoose');

const billSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    billType: {
        type: String,
        enum: ['airtime', 'data', 'electricity', 'cable', 'education'],
        required: true,
    },
    service: {
        type: String,
        required: true,
    },
    provider: {
      type: String,
      required: true,
    },
    plan: {
      type: String,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
    },
    customerNumber: {
      type: String,
      required: true,
    },
    customerName: {
      type: String,
      default: null,
    },
    reference: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },
    token: {
      type: String,
      default: null,
    },
    pin: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bill", billSchema);
