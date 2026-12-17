const Joi = require('joi');

const sendValidationError = (error, res) => {
    if (error) {
        return res.status(400).json({ message: error.details[0].message });
    }
    return null;
};

const validate = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: true, convert: true });
    if (sendValidationError(error, res)) return;
    return next();
};

const validateParams = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.params, { abortEarly: true, convert: true });
    if (sendValidationError(error, res)) return;
    return next();
};

const validateQuery = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.query, { abortEarly: true, convert: true });
    if (sendValidationError(error, res)) return;
    return next();
};

const sendMoneyValidator = validate(Joi.object({
    accountNumber: Joi.string().trim().pattern(/^\d{10}$/).required().messages({
        'string.pattern.base': 'Account number must contain exactly 10 digits.'
    }),
    bankCode: Joi.string().trim().min(1).max(20).required(),
    bankName: Joi.string().trim().max(100).allow(''),
    accountName: Joi.string().trim().min(2).max(100).required(),
    amount: Joi.number().positive().precision(2).required().messages({
        'number.positive': 'Amount must be greater than zero.'
    }),
    narration: Joi.string().trim().max(200).allow(''),
    pin: Joi.string().trim().pattern(/^\d{4,6}$/).allow('').messages({
        'string.pattern.base': 'Transaction PIN must contain 4 to 6 digits.'
    })
}).unknown(false));

const resolveAccountValidator = validate(Joi.object({
    bankCode: Joi.string().trim().min(1).max(20).required(),
    accountNumber: Joi.string().trim().pattern(/^\d{10}$/).required().messages({
        'string.pattern.base': 'Account number must contain exactly 10 digits.'
    })
}).unknown(false));

const addBeneficiaryValidator = validate(Joi.object({
    accountName: Joi.string().trim().min(2).max(100).required(),
    accountNumber: Joi.string().trim().pattern(/^\d{10}$/).required().messages({
        'string.pattern.base': 'Account number must contain exactly 10 digits.'
    }),
    bankCode: Joi.string().trim().min(1).max(20).required(),
    bankName: Joi.string().trim().min(1).max(100).required(),
    nickname: Joi.string().trim().max(50).allow('')
}).unknown(false));

const updateBeneficiaryValidator = validate(Joi.object({
    nickname: Joi.string().trim().max(50).allow(''),
    accountName: Joi.string().trim().min(2).max(100)
}).min(1).unknown(false));

const objectIdParamsValidator = validateParams(Joi.object({
    id: Joi.string().hex().length(24).required().messages({
        'string.hex': 'ID must be a valid MongoDB ObjectId.',
        'string.length': 'ID must be a valid MongoDB ObjectId.'
    })
}).unknown(false));

const transactionQueryValidator = validateQuery(Joi.object({
    category: Joi.string().trim().valid('Transfer', 'Funding', 'Airtime', 'Data', 'Bills')
}).unknown(false));

module.exports = {
    sendMoneyValidator,
    resolveAccountValidator,
    addBeneficiaryValidator,
    updateBeneficiaryValidator,
    objectIdParamsValidator,
    transactionQueryValidator
};
