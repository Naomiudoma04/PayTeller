
exports.signUpTemplate = (fullName, otp) => {
    return `
        <div style="background-color: #f4f7f5; padding: 40px 15px; font-family: Arial, sans-serif;">

            <div style="max-width: 500px; margin: auto; background-color: #ffffff; border-radius: 12px; overflow: hidden;">

                <div style="background-color: #176b52; padding: 25px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 28px;">
                        PayTeller
                    </h1>
                    <p style="color: #e0f2e9; margin: 8px 0 0;">
                        Simple. Secure. Reliable.
                    </p>
                </div>

                <div style="padding: 35px 25px; text-align: center;">

                    <h2 style="color: #18352f;">
                        Welcome to PayTeller!
                    </h2>

                    <p style="color: #555; font-size: 15px;">
                        Hello ${fullName},
                    </p>

                    <p style="color: #555; line-height: 1.7;">
                        Thank you for creating an account with PayTeller.
                        We are happy to have you on board!
                    </p>

                    <p style="color: #555;">
                        Please use the verification code below to confirm your email address.
                    </p>

                    <div style="background-color: #f0f7f3; padding: 20px; border-radius: 10px; margin: 25px 0;">
                        <h1 style="color: #176b52; letter-spacing: 10px; font-size: 32px; margin: 0;">
                            ${otp}
                        </h1>
                    </div>

                    <p style="color: #777; font-size: 13px;">
                        This verification code expires in 10 minutes.
                    </p>

                    <p style="color: #555; font-size: 14px; line-height: 1.6;">
                        If you did not create this account, please ignore this email.
                    </p>

                </div>

                <div style="background-color: #f4f7f5; padding: 20px; text-align: center;">
                    <p style="color: #176b52; font-weight: bold; margin: 0;">
                        PayTeller Team
                    </p>
                    <p style="color: #888; font-size: 12px;">
                        Keeping your experience simple and secure.
                    </p>
                </div>

            </div>
        </div>
    `;
};



// Resend OTP Template
exports.resendOTP = (fullName, otp) => {
    return `
        <div style="background-color: #f4f7f5; padding: 40px 15px; font-family: Arial, sans-serif;">

            <div style="max-width: 500px; margin: auto; background-color: #ffffff; border-radius: 12px; overflow: hidden;">

                <div style="background-color: #176b52; padding: 25px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0;">PayTeller</h1>
                    <p style="color: #e0f2e9;">Email Verification</p>
                </div>

                <div style="padding: 35px 25px; text-align: center;">

                    <h2 style="color: #18352f;">Your New OTP</h2>

                    <p style="color: #555;">
                        Hello ${fullName},
                    </p>

                    <p style="color: #555; line-height: 1.7;">
                        You requested a new verification code.
                        Please use the code below to verify your email.
                    </p>

                    <div style="background-color: #f0f7f3; padding: 20px; border-radius: 10px; margin: 25px 0;">
                        <h1 style="color: #176b52; letter-spacing: 10px; font-size: 32px; margin: 0;">
                            ${otp}
                        </h1>
                    </div>

                    <p style="color: #777; font-size: 13px;">
                        This OTP expires in 5 minutes.
                    </p>

                    <p style="color: #555; font-size: 14px;">
                        If you did not request this code, please ignore this email.
                    </p>

                </div>

                <div style="background-color: #f4f7f5; padding: 20px; text-align: center;">
                    <p style="color: #176b52; font-weight: bold;">PayTeller Team</p>
                    <p style="color: #888; font-size: 12px;">
                        Keeping your experience simple and secure.
                    </p>
                </div>

            </div>
        </div>
    `;
};



// Forgot Password Template
exports.forgotPassword = (fullName, otp) => {
    return `
        <div style="background-color: #f4f7f5; padding: 40px 15px; font-family: Arial, sans-serif;">

            <div style="max-width: 500px; margin: auto; background-color: #ffffff; border-radius: 12px; overflow: hidden;">

                <div style="background-color: #176b52; padding: 25px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0;">PayTeller</h1>
                    <p style="color: #e0f2e9;">Password Recovery</p>
                </div>

                <div style="padding: 35px 25px; text-align: center;">

                    <h2 style="color: #18352f;">Reset Your Password</h2>

                    <p style="color: #555;">
                        Hello ${fullName},
                    </p>

                    <p style="color: #555; line-height: 1.7;">
                        We received a request to reset your PayTeller account password.
                        Use the OTP below to continue.
                    </p>

                    <div style="background-color: #f0f7f3; padding: 20px; border-radius: 10px; margin: 25px 0;">
                        <h1 style="color: #176b52; letter-spacing: 10px; font-size: 32px; margin: 0;">
                            ${otp}
                        </h1>
                    </div>

                    <p style="color: #777; font-size: 13px;">
                        This OTP expires in 5 minutes.
                    </p>

                    <p style="color: #555; font-size: 14px; line-height: 1.6;">
                        If you did not request a password reset, please ignore this email.
                        Your password will remain unchanged.
                    </p>

                </div>

                <div style="background-color: #f4f7f5; padding: 20px; text-align: center;">
                    <p style="color: #176b52; font-weight: bold;">PayTeller Team</p>
                    <p style="color: #888; font-size: 12px;">
                        Keeping your experience simple and secure.
                    </p>
                </div>

            </div>
        </div>
    `;
};
