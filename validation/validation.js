
const Joi = require('joi');


const validate = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: true,
            stripUnknown: true
        });

        if (error) {
            return res.status(400).json({
                message: error.details[0].message.replace(/"/g, '')
            });
        }

        req.body = value;
        next();
    };
};


const emailRule = Joi.string()
    .email()
    .trim()
    .lowercase()
    .required()
    .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
    });

const passwordRule = Joi.string()
    .min(8)
    .max(50)
    .required()
    .messages({
        'string.min': 'Password must be at least 8 characters long',
        'string.max': 'Password cannot exceed 50 characters',
        'any.required': 'Password is required'
    });

const phoneRule = Joi.string()
    .pattern(/^(\+234|0)[789][01]\d{8}$/)
    .messages({
        'string.pattern.base': 'Please provide a valid Nigerian phone number'
    });

const otpRule = Joi.string()
    .length(6)
    .pattern(/^\d+$/)
    .required()
    .messages({
        'string.length': 'OTP must be exactly 6 digits',
        'string.pattern.base': 'OTP must contain only numbers',
        'any.required': 'OTP is required'
    });

const signupSchema = Joi.object({
    firstName: Joi.string().trim().min(2).max(50).required(),
    middleName: Joi.string().trim().min(2).max(50).required(),
    lastName: Joi.string().trim().min(2).max(50).required(),
    email: emailRule,
    phoneNumber: phoneRule.required(),
    password: passwordRule,

    confirmPassword: Joi.string()
        .valid(Joi.ref('password'))
        .required()
        .messages({
            'any.only': 'Password does not match',
            'any.required': 'Confirm password is required'
        })
});



const submitKYCSchema = Joi.object({
    dob: Joi.date().iso().less('now').required().messages({
        'date.base': 'Please provide a valid date of birth',
        'date.less': 'Date of birth must be in the past',
        'any.required': 'Date of birth is required'
    }),

    stateResidence: Joi.string().trim().min(2).max(50).required(),

    residentialAddress: Joi.string().trim().min(5).max(200).required(),

    gender: Joi.string()
        .valid('Male', 'Female')
        .required()
        .messages({
            'any.only': 'Gender must be either Male or Female'
        }),

    bvn: Joi.string()
        .length(11)
        .pattern(/^\d+$/)
        .optional()
        .messages({
            'string.length': 'BVN must be exactly 11 digits',
            'string.pattern.base': 'BVN must contain only numbers'
        }),

    nin: Joi.string()
        .length(11)
        .pattern(/^\d+$/)
        .optional()
        .messages({
            'string.length': 'NIN must be exactly 11 digits',
            'string.pattern.base': 'NIN must contain only numbers'
        })

}).or('bvn', 'nin').messages({
    'object.missing': 'Please provide either your NIN or BVN'
});



const verifyOTPSchema = Joi.object({
    email: emailRule,
    otp: otpRule
});



const emailOnlySchema = Joi.object({
    email: emailRule
});



const loginSchema = Joi.object({
    email: emailRule,

    password: Joi.string()
        .required()
        .messages({
            'any.required': 'Password is required'
        })
});


const forgotPasswordSchema = Joi.object({
    email: emailRule
});


const verifyPasswordResetOTPSchema = Joi.object({
    email: emailRule,
    otp: otpRule
});



const resetPasswordSchema = Joi.object({
    email: emailRule,
    password: passwordRule,

    confirmPassword: Joi.string()
        .valid(Joi.ref('password'))
        .required()
        .messages({
            'any.only': 'Password does not match',
            'any.required': 'Confirm password is required'
        })
});


const updateUserSchema = Joi.object({
    firstName: Joi.string().trim().min(2).max(50).optional(),

    middleName: Joi.string()
        .trim()
        .min(2)
        .max(50)
        .allow('')
        .optional(),

    lastName: Joi.string().trim().min(2).max(50).optional(),

    phoneNumber: phoneRule.optional()

}).min(1).messages({
    'object.min': 'Please provide at least one field to update'
});


module.exports = {
    validate,
    signupSchema,
    submitKYCSchema,
    verifyOTPSchema,
    emailOnlySchema,
    loginSchema,
    forgotPasswordSchema,
    verifyPasswordResetOTPSchema,
    resetPasswordSchema,
    updateUserSchema
};
