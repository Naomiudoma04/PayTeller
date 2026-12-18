const express = require('express');
const router = express.Router();
const { getWallet, getBanks, sendMoney, getAllTransactions, getOneTransaction, beneficiaries, addBeneficiary, updateBeneficiary, deleteBeneficiary, resolveAccount, paymentWebhook, fundWallet, addMoney } = require('../controllers/transactionController');
const { authenticate } = require('../middleware/auth'); // Dev 1's JWT auth middleware
const {
    sendMoneyValidator,
    resolveAccountValidator,
    addBeneficiaryValidator,
    updateBeneficiaryValidator,
    objectIdParamsValidator,
    transactionQueryValidator
} = require('../middleware/transactionValidator');




router.post('/webhooks/payment', paymentWebhook);
router.post('/wallet/fund', authenticate, fundWallet);
router.get('/wallet/add-money', authenticate, addMoney);
router.get('/wallet', authenticate, getWallet);


router.get('/allBanks', authenticate, getBanks);
router.post('/transfers', authenticate, sendMoneyValidator, sendMoney);

router.get('/getAllTransactions', authenticate, transactionQueryValidator, getAllTransactions);
router.get('/transactions/:id', authenticate, getOneTransaction);

router.post('/banks/resolve-account', authenticate, resolveAccountValidator, resolveAccount);


router.get('/getAllBeneficiaries', authenticate, beneficiaries);
router.post('/createBeneficiaries', authenticate, addBeneficiaryValidator, addBeneficiary);
router.patch('/updateBeneficiaries/:id', authenticate, objectIdParamsValidator, updateBeneficiaryValidator, updateBeneficiary);
router.delete('/deleteBeneficiaries/:id', authenticate, objectIdParamsValidator, deleteBeneficiary);

module.exports = router;
