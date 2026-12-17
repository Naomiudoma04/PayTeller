const express = require('express');
const router = express.Router();

const { initializeBillPayment, verifyCustomer, buyBillPayment, verifyBillPayment, getServices, getProviders, getPlans } = require('../controllers/billController');

router.post('/initialize', initializeBillPayment);
router.post('/verify-customer', verifyCustomer);
router.post('/buy', buyBillPayment);
router.get('/verify/:reference', verifyBillPayment);
router.get('/services', getServices);
router.get('/services/:id/providers', getProviders);
router.get('/providers/:id/plans', getPlans);

module.exports = router;
