const express = require('express');
const router = express.Router();
const { getWallet, addMoney, getBanks, sendMoney, getAllTransactions, getOneTransaction, beneficiaries, addBeneficiary, updateBeneficiary, deleteBeneficiary, resolveAccount, paymentWebhook } = require('../controllers/transactionController');
const { authenticate } = require('../middleware/auth'); // Dev 1's JWT auth middleware
const {
    sendMoneyValidator,
    resolveAccountValidator,
    addBeneficiaryValidator,
    updateBeneficiaryValidator,
    objectIdParamsValidator,
    transactionQueryValidator
} = require('../middleware/transactionValidator');

// Webhook MUST be public (Korapay calls it without a user JWT)
router.post('/webhooks/payment', paymentWebhook);

// Protected user routes
router.get('/wallet', authenticate, getWallet);
router.post('/wallet/fund', authenticate, addMoney);

router.get('/banks', authenticate, getBanks);
router.post('/transfers', authenticate, sendMoneyValidator, sendMoney);

router.get('/transactions', authenticate, transactionQueryValidator, getAllTransactions);
router.get('/transactions/:id', authenticate, getOneTransaction);

router.post('/banks/resolve-account', authenticate, resolveAccountValidator, resolveAccount);


router.get('/beneficiaries', authenticate, beneficiaries);
router.post('/beneficiaries', authenticate, addBeneficiaryValidator, addBeneficiary);
router.patch('/beneficiaries/:id', authenticate, objectIdParamsValidator, updateBeneficiaryValidator, updateBeneficiary);
router.delete('/beneficiaries/:id', authenticate, objectIdParamsValidator, deleteBeneficiary);

module.exports = router;
