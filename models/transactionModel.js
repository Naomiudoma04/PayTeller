const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  reference: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  providerReference: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Transfer', 'Funding', 'Airtime', 'Data', 'Bills'],
    index: true
  },
  flow: {
    type: String,
    required: true,
    enum: ['Credit', 'Debit']
  },
  amount: {
    type: Number,
    required: true,
    min: [1, 'Amount must be greater than 0']
  },
  fee: {
    type: Number,
    default: 0
  },
  balanceBefore: {
    type: Number,
    required: true
  },
  balanceAfter: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    required: true,
    enum: ['Pending', 'Success', 'Failed', 'Reversed'],
    default: 'Pending',
    index: true
  },
  narration: {
    type: String,
    trim: true
  },
  metaData: {
    transfer: {
      transferType: {
        type: String,
        enum: ['Internal_Wallet', 'External_Bank']
      },
      recipientName: String,
      recipientAccountNumber: String,
      recipientBankCode: String,
      recipientBankName: String,
      sessionId: String
    },
    funding: {
      channel: {
        type: String,
        enum: ['Virtual_Account', 'Ussd']
      },
      senderName: String,
      senderAccountNumber: String,
      senderBankName: String
    },
    telecom: {
      network: {
        type: String,
        enum: ['Mtn', 'Airtel', 'Glo', '9mobile']
      },
      phoneNumber: String,
      dataPlanCode: String,
      dataPlanName: String
    },
    bill: {
      billCategory: {
        type: String,
        enum: ['Electricity', 'Cable_Tv', 'Betting', 'Internet']
      },
      billerName: String,
      customer_Id: String,
      meterType: {
        type: String,
        enum: ['Prepaid', 'Postpaid']
      },
      token: String,
      units: String
    }
  }
}, {
  timestamps: true
});

transactionSchema.index({ userId: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
