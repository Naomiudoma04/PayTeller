const crypto = require('crypto');
const axios = require('axios');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt'); 
const User = require('../models/userModel');
const Transaction = require('../models/transactionModel');

const KORA_BASE_URL = 'https://api.korapay.com/merchant/api/v1';
const koraHeaders = {
  Authorization: `Bearer ${process.env.KORA_SECRET}`,
  'Content-Type': 'application/json'
};


exports.fundWallet = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+bvn +nin');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.virtualAccount?.accountNumber) {
      return res.status(200).json({
        message: 'Transfer to your dedicated account to fund your wallet',
        data: user.virtualAccount
      });
    }


    if (!user.bvn) {
      return res.status(400).json({
        message: 'BVN is required before generating a funding bank account'
      });
    }

    if (!/^\d{11}$/.test(user.bvn)) {
      return res.status(400).json({
        message: 'A valid 11-digit BVN is required before generating a funding bank account'
      });
    }

    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
    const accountReference = `VBA_${user._id}_${Date.now()}`;

    const isTestKey = process.env.KORA_SECRET?.startsWith('sk_test_');
    const bankCode = process.env.KORA_VIRTUAL_ACCOUNT_BANK_CODE || (isTestKey ? '000' : '035');

    const payload = {
      account_name: fullName,
      account_reference: accountReference,
      permanent: true,
      bank_code: bankCode,
      customer: {
        name: fullName,
        email: user.email
      },
      kyc: {
        bvn: user.bvn,
        ...(user.nin && { nin: user.nin })
      }
    };

    const koraRes = await axios.post(
      'https://api.korapay.com/merchant/api/v1/virtual-bank-account',
      payload,
      { headers: koraHeaders }
    );

    const vba = koraRes.data.data;

    user.virtualAccount = {
      bankName: vba.bank_name,
      accountNumber: vba.account_number,
      accountName: vba.account_name,
      accountReference: vba.account_reference
    };
    await user.save();

    return res.status(201).json({
      message: 'Virtual bank account generated successfully',
      data: user.virtualAccount
    });
  } catch (error) {
    return res.status(error.response?.status || 500).json({
      message: error.response?.data?.message || error.message,
      details: error.response?.data?.data || undefined
    });
  }
};

exports.addMoney = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('virtualAccount');
    if (!user) return res.status(404).json({ 
        message: 'User not found' 
    });

    if (!user.virtualAccount?.accountNumber) {
      return res.status(400).json({
        message: 'Complete BVN/NIN verification to generate your dedicated funding account'
      });
    }

    return res.status(200).json({
      message: 'Transfer to your dedicated account below to fund your wallet',
      data: user.virtualAccount
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getWallet = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('walletBalance currency virtualAccount');
    if (!user) return res.status(404).json({
         message: 'User not found' 
        });

    const now = new Date();
    const startOfMonthWAT = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, -1, 0, 0, 0));

    const spendAgg = await Transaction.aggregate([
      {
        $match: {
          userId,
          flow: 'Debit',
          status: 'Success',
          createdAt: { $gte: startOfMonthWAT }
        }
      },
      {
        $group: {
          _id: null,
          totalMonthlySpend: { $sum: '$amount' }
        }
      }
    ]);

    const monthlySpendKobo = spendAgg[0]?.totalMonthlySpend || 0;
    const walletBalance = user.walletBalance ?? Math.round((user.wallet || 0) * 100);

    return res.status(200).json({
      message: 'Wallet retrieved successfully',
      data: {
        currency: user.currency || 'NGN',
        balance: walletBalance / 100,
        balanceInKobo: walletBalance,
        monthlySpend: monthlySpendKobo / 100,
        monthlySpendInKobo: monthlySpendKobo,
        virtualAccount: user.virtualAccount || null
      }
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.paymentWebhook = async (req, res) => {
  const { event, data } = req.body || {};

  try {
    const signature = req.headers['x-korapay-signature'];
    if (!data) return res.status(400).json({ message: 'Webhook data is missing' });
    if (!signature) return res.status(401).json({ message: 'Kora signature is missing' });
    if (!process.env.KORA_SECRET) {
      return res.status(500).json({ message: 'KORA_SECRET is not configured' });
    }

    const hash = crypto
      .createHmac('sha256', process.env.KORA_SECRET)
      .update(JSON.stringify(data))
      .digest('hex');
    const providedSignature = Buffer.from(signature, 'hex');
    const expectedSignature = Buffer.from(hash, 'hex');

    if (providedSignature.length !== expectedSignature.length ||
        !crypto.timingSafeEqual(providedSignature, expectedSignature)) {
      return res.status(401).json({ message: 'Invalid signature' });
    }

    if (event !== 'charge.success' || data.status !== 'success') {
      return res.status(200).json({ message: 'Webhook event ignored' });
    }

    if (!data.reference) {
      return res.status(400).json({ message: 'Payment reference is missing' });
    }

    const virtualAccount = data.virtual_bank_account_details?.virtual_bank_account;
    const accountConditions = [];
    if (virtualAccount?.account_reference) {
      accountConditions.push({ 'virtualAccount.accountReference': virtualAccount.account_reference });
    }
    if (virtualAccount?.account_number) {
      accountConditions.push({ 'virtualAccount.accountNumber': virtualAccount.account_number });
    }
    if (accountConditions.length === 0) {
      return res.status(400).json({ message: 'Virtual account details are missing' });
    }

    const amountInKobo = Math.round(Number(data.amount) * 100);
    if (!Number.isFinite(amountInKobo) || amountInKobo <= 0) {
      return res.status(400).json({ message: 'Invalid funding amount' });
    }

    const session = await mongoose.startSession();
    let alreadyProcessed = false;

    try {
      await session.withTransaction(async () => {
        const existingTx = await Transaction.findOne({ reference: data.reference }).session(session);
        if (existingTx) {
          alreadyProcessed = true;
          return;
        }

        const user = await User.findOne({ $or: accountConditions }).session(session);
        if (!user) {
          const error = new Error('User not found for virtual account');
          error.code = 'VIRTUAL_ACCOUNT_USER_NOT_FOUND';
          throw error;
        }

        const balanceBefore = user.walletBalance ?? Math.round((user.wallet || 0) * 100);
        const balanceAfter = balanceBefore + amountInKobo;
        const payer = data.virtual_bank_account_details?.payer_bank_account;

        user.walletBalance = balanceAfter;
        await user.save({ session });

        await Transaction.create([{
          userId: user._id,
          reference: data.reference,
          providerReference: data.payment_reference,
          category: 'Funding',
          flow: 'Credit',
          amount: amountInKobo,
          balanceBefore,
          balanceAfter,
          status: 'Success',
          narration: data.narration || `Wallet funding from ${payer?.account_name || 'Bank Transfer'}`,
          metaData: {
            funding: {
              channel: 'Virtual_Account',
              senderName: payer?.account_name,
              senderAccountNumber: payer?.account_number,
              senderBankName: payer?.bank_name
            }
          }
        }], { session });
      });
    } finally {
      await session.endSession();
    }

    return res.status(200).json({
      message: alreadyProcessed ? 'Already processed' : 'Webhook processed'
    });
  } catch (error) {
    console.error('Kora payment webhook failed:', error.message);
    return res.status(500).json({ 
        message: error.message 
    });
  }
};

exports.getBanks = async (req, res) => {
  try {
    const response = await axios.get(`${KORA_BASE_URL}/merchant/api/v1/misc/banks?countryCode=NG`, {
      headers: koraHeaders
    });

    return res.status(200).json({
      message: 'Banks retrieved successfully',
      data: response.data.data
    });
  } catch (error) {
    return res.status(500).json({
      message: error.response?.data?.message || 'Failed to fetch banks'
    });
  }
};



exports.sendMoney = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { accountNumber, bankCode, bankName, accountName, amount, narration, pin } = req.body;

    if (!accountNumber || !bankCode || !amount || amount <= 0) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Valid recipient details and amount are required' 
    });
    }

    const sender = await User.findById(req.user._id).select('+transactionPin').session(session);
    if (!sender) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (sender.transactionPin && pin) {
      const isPinValid = await bcrypt.compare(String(pin), sender.transactionPin);
      if (!isPinValid) {
        await session.abortTransaction();
        return res.status(401).json({ 
            message: 'Invalid transaction PIN' 
        });
      }
    }

    const amountInKobo = Math.round(Number(amount) * 100);
    if (sender.walletBalance < amountInKobo) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Insufficient wallet balance' 
    });
    }

    const reference = `TRF_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const balanceBefore = sender.walletBalance;
    sender.walletBalance -= amountInKobo;
    const balanceAfter = sender.walletBalance;

    await sender.save({ session })

    const koraPayload = {
      reference,
      destination: {
        type: 'bank_account',
        amount: Number(amount), // Korapay expects Naira
        currency: 'NGN',
        narration: narration || `Transfer to ${accountName}`,
        bank_account: {
          bank: bankCode,
          account: accountNumber
        },
        customer: {
          name: accountName,
          email: sender.email
        }
      }
    };

    const koraResponse = await axios.post(
      `${KORA_BASE_URL}/transactions/disburse`,
      koraPayload,
      { headers: koraHeaders }
    );

    const [tx] = await Transaction.create(
      [
        {
          userId: sender._id,
          reference,
          providerReference: koraResponse.data?.data?.reference,
          category: 'TRANSFER',
          flow: 'DEBIT',
          amount: amountInKobo,
          balanceBefore,
          balanceAfter,
          status: 'SUCCESS',
          narration: narration || `Transfer to ${accountName}`,
          metadata: {
            transfer: {
              transferType: 'EXTERNAL_BANK',
              recipientName: accountName,
              recipientAccountNumber: accountNumber,
              recipientBankCode: bankCode,
              recipientBankName: bankName
            }
          }
        }
      ],
      { session }
    );

    await session.commitTransaction();

    return res.status(201).json({
      message: 'Transfer successful',
      data: tx
    });
  } catch (error) {
        await session.abortTransaction();
        return res.status(500).json({
        message: error.response?.data?.message || error.message
    });
  }; 

};

exports.resolveAccount = async (req, res) => {
  try {
    const { bankCode, accountNumber } = req.body;
    if (!bankCode || !accountNumber) {
      return res.status(400).json({ message: 'bankCode and accountNumber are required' });
    }

    const response = await axios.post(
      `${KORA_BASE_URL}/misc/banks/resolve`,
      { bank: bankCode, account: accountNumber },
      { headers: koraHeaders }
    );

    return res.status(200).json({
      message: 'Account resolved successfully',
      data: {
        accountName: response.data.data.account_name,
        accountNumber: response.data.data.account_number,
        bankCode
      }
    });
  } catch (error) {
    return res.status(400).json({
      message: error.response?.data?.message || 'Could not resolve bank account'
    });
  }
};
exports.getAllTransactions = async (req, res) => {
try {
    const userId = req.user._id;
    const filter = { userId };
    const { category } = req.query;
    if (category) filter.category = category.toUpperCase();
    const [transactions, totalCount, totalsAgg] = await Promise.all([
        Transaction.find(filter)
        .sort({ createdAt: -1 }),
        Transaction.aggregate([
        {
            $match: {
            userId: new mongoose.Types.ObjectId(userId),
            status: 'SUCCESS'
            }
        },
        {
            $group: {
            _id: '$flow',
            totalAmount: { $sum: '$amount' }
            }
        }
    ])
    ]);
    let totalCreditKobo = 0;
    let totalDebitKobo = 0;
    totalsAgg.forEach((item) => {
        if (item._id === 'CREDIT') totalCreditKobo = item.totalAmount;
        if (item._id === 'DEBIT') totalDebitKobo = item.totalAmount;
        });
    return res.status(200).json({
        message: 'Transactions retrieved successfully',
        totals: {  totalIn: totalCreditKobo / 100,  totalOut: totalDebitKobo / 100,  totalInKobo: totalCreditKobo, totalOutKobo: totalDebitKobo },
        data: transactions
    });
} catch (error) {
    return res.status(500).json({ 
        message: error.message 
    });
    }
};

exports.getOneTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const query = mongoose.Types.ObjectId.isValid(id)
        ? { _id: id, userId: req.user._id }
        : { reference: id, userId: req.user._id };
        const transaction = await Transaction.findOne(query);
        if (!transaction) {
        return res.status(404).json({ 
            message: 'Transaction not found' 
        });
        }
        return res.status(200).json({
            message: 'Transaction details retrieved',
            data: transaction
        });
    } catch (error) {
    return res.status(500).json({ 
        message: error.message 
    });
    }
    };
    
exports.beneficiaries = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('beneficiaries');
        if (!user) return res.status(404).json({ 
            message: 'User not found' 
        });
        return res.status(200).json({
            message: 'Beneficiaries retrieved successfully',
            data: user.beneficiaries
        });
    } catch (error) {
        return res.status(500).json({ 
            message: error.message 
        });
        }
    };

exports.addBeneficiary = async (req, res) => {
    try {
        const { accountName, accountNumber, bankCode, bankName, nickname } = req.body;
        if (!accountName || !accountNumber || !bankCode || !bankName) {
            return res.status(400).json({
            message: 'accountName, accountNumber, bankCode, and bankName are required'
        });
        }
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ 
            message: 'User not found' 
        });
        const exists = user.beneficiaries.some(
        (b) => b.accountNumber === accountNumber && b.bankCode === bankCode
        );
        if (exists) {
        return res.status(409).json({ 
            message: 'Beneficiary already saved' 
        });
        }
        user.beneficiaries.push({
        accountName,
        accountNumber,
        bankCode,
        bankName,
        nickname
        });
        await user.save();
        const added = user.beneficiaries[user.beneficiaries.length - 1];
        return res.status(201).json({
            message: 'Beneficiary added successfully',
            data: added
        });
    } catch (error) {
    return res.status(500).json({ message: error.message });
    }
    };
    
exports.updateBeneficiary = async (req, res) => {
    try {
        const { id } = req.params;
        const { nickname, accountName } = req.body;
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ 
            message: 'User not found'
         });
        const beneficiary = user.beneficiaries.id(id);
        if (!beneficiary) {
            return res.status(404).json({ 
                message: 'Beneficiary not found'
            });
            }
        if (nickname !== undefined) beneficiary.nickname = nickname;
        if (accountName !== undefined) beneficiary.accountName = accountName;
        
        await user.save();
        
        return res.status(200).json({
            message: 'Beneficiary updated successfully',
            data: beneficiary
        });
    } catch (error) {
         return res.status(500).json({ 
            message: error.message
             });
        }
    };

exports.deleteBeneficiary = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ 
            message: 'User not found'
         });
        const beneficiary = user.beneficiaries.id(id);
        if (!beneficiary) {
            return res.status(404).json({ 
                message: 'Beneficiary not found'
            });
            }
            
        user.beneficiaries.pull(id);
        await user.save();
        
        return res.status(200).json({
        message: 'Beneficiary deleted successfully'
        });
    } catch (error) {
        return res.status(500).json({ 
            message: error.message
        });
        }
    }

