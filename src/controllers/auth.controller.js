
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../../utils/sendEmail');
const bcrypt = require('bcryptjs');

// ==========================================
// 1. REGISTER NEW STUDENT
// ==========================================

const registerUser = async (req, res) => {

    try {

        const {
            fullName,
            phone,
            email,
            password,
            PRN,
            year,
            course
        } = req.body;

        // Check required fields
        if (!fullName || !phone || !email ||
            !password || !PRN || !year || !course) {

            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });

        }

        // Validate email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid email address'
            });
        }

        // Validate password
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters'
            });
        }

        // Validate phone
        const phonePattern = /^\+?[0-9]{10,15}$/;

        if (!phonePattern.test(phone)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number'
            });
        }

        // Check duplicate email or PRN
        const existingUser = await User.findOne({
            $or: [
                { email: email.toLowerCase().trim() },
                { PRN: PRN.trim() }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'Email or PRN already registered'
            });
        }

        // Create student
        const newUser = await User.create({
            fullName,
            phone,
            email: email.toLowerCase().trim(),
            password,
            PRN: PRN.trim(),
            year,
            course
        });

        res.status(201).json({
            success: true,
            message: 'Registration successful!',

            user: {
                id: newUser._id,
                fullName: newUser.fullName,
                email: newUser.email,
                year: newUser.year,
                course: newUser.course,
                role: newUser.role
            }
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Email or PRN already registered'
            });
        }

        console.error('Registration error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Registration failed'
        });

    }

};


// ==========================================
// 2. LOGIN EXISTING STUDENT
// ==========================================

const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Find user by email
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check active status
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account is inactive'
            });
        }

        // Compare password
        const isPasswordCorrect =
            await user.comparePassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '1d'
            }
        );

        // Set HTTP-only cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000
        });

        // Send user information
        res.status(200).json({
            success: true,
            message: 'Login successful!',

            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                year: user.year,
                course: user.course
            }
        });

    } catch (error) {

        console.error('Login error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Login failed'
        });

    }

};


// ==========================================
// 3. LOGOUT STUDENT
// ==========================================

const logoutUser = (req, res) => {

    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
    });

    res.status(200).json({
        success: true,
        message: 'Logged out successfully'
    });

};


// ==========================================
// 4. GET LOGGED-IN USER PROFILE
// ==========================================

const getMe = async (req, res) => {

    try {

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,

            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                PRN: user.PRN,
                phone: user.phone,
                role: user.role,
                year: user.year,
                course: user.course
            }
        });

    } catch (error) {

        console.error('Profile error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch profile'
        });

    }

};


// ==========================================
// 5. UPDATE USER PROFILE
// ==========================================

const updateProfile = async (req, res) => {

    try {

        const { fullName, phone, year, course } = req.body;

        // Check if at least one editable field is provided
        if (
            fullName === undefined &&
            phone === undefined &&
            year === undefined &&
            course === undefined
        ) {

            return res.status(400).json({
                success: false,
                message: 'No profile fields provided for update'
            });

        }

        // Validate full name
        if (fullName !== undefined) {

            if (!fullName.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Full name cannot be empty'
                });
            }

        }

        // Validate phone
        if (phone !== undefined) {

            const phonePattern = /^\+?[0-9]{10,15}$/;

            if (!phonePattern.test(phone.trim())) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid phone number'
                });
            }

        }

        // Validate year
        if (year !== undefined && !year.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Year cannot be empty'
            });
        }

        // Validate course
        if (course !== undefined && !course.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Course cannot be empty'
            });
        }

        // Find user
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update only allowed fields
        if (fullName !== undefined) {
            user.fullName = fullName.trim();
        }

        if (phone !== undefined) {
            user.phone = phone.trim();
        }

        if (year !== undefined) {
            user.year = year.trim();
        }

        if (course !== undefined) {
            user.course = course.trim();
        }

        await user.save();

        // Return updated profile
        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',

            user: {
                id: user._id,
                fullName: user.fullName,
                phone: user.phone,
                email: user.email,
                PRN: user.PRN,
                year: user.year,
                course: user.course,
                role: user.role
            }
        });

    } catch (error) {

        console.error('Profile update error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to update profile'
        });

    }

};


// ==========================================
// 6. FORGOT PASSWORD
// ==========================================

const forgotPassword = async (req, res) => {

    try {

        const { email } = req.body;

        if (!email || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        // Always return a generic response
        // so email addresses cannot be discovered
        const genericMessage =
            'If an account exists with this email, a password reset link has been sent.';

        if (!user || !user.isActive) {
            return res.status(200).json({
                success: true,
                message: genericMessage
            });
        }

        // Generate a random token
        const resetToken = crypto.randomBytes(32).toString('hex');

        // Hash token for database storage
        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Save token and expiry
        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires =
            Date.now() + 15 * 60 * 1000;

        await user.save();

        // Create reset link
        const resetURL =
            `${process.env.CLIENT_URL}/reset-password.html?token=${resetToken}`;

        // Send email
        await sendEmail({
            to: user.email,
            subject: 'Campus Connect - Password Reset',
            text: `You requested a password reset.

Click the following link to reset your password:
${resetURL}

This link expires in 15 minutes.

If you did not request this, ignore this email.`,
            html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;color:#333;">
                    <h2 style="color:#7c3aed;">Campus Connect</h2>

                    <h3>Password Reset Request</h3>

                    <p>You requested to reset your Campus Connect password.</p>

                    <p>
                        <a href="${resetURL}"
                           style="display:inline-block;padding:12px 20px;background:#7c3aed;color:white;text-decoration:none;border-radius:8px;">
                           Reset Password
                        </a>
                    </p>

                    <p>Or copy this link into your browser:</p>

                    <p style="word-break:break-all;">${resetURL}</p>

                    <p><strong>This link expires in 15 minutes.</strong></p>

                    <p>If you did not request this password reset, you can ignore this email.</p>

                    <hr>

                    <small>Campus Connect - Lost and Found Portal</small>
                </div>
            `
        });

        res.status(200).json({
            success: true,
            message: genericMessage
        });

    } catch (error) {

        console.error('Forgot password error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to process password reset request'
        });

    }

};


// ==========================================
// 7. RESET PASSWORD
// ==========================================
const resetPassword = async (req, res) => {
    console.log('RESET PASSWORD CONTROLLER HIT');
    try {
        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: 'Token and new password are required'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters'
            });
        }

        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        }).select('+resetPasswordToken +resetPasswordExpires');

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired password reset link'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = await User.updateOne(
            { _id: user._id },
            {
                $set: { password: hashedPassword },
                $unset: {
                    resetPasswordToken: 1,
                    resetPasswordExpires: 1
                }
            }
        );

        // Verify the password saved in the database
        const savedUser = await User.findById(user._id)
            .select('+password');

        const verification = await bcrypt.compare(
            password,
            savedUser.password
        );

        console.log('Reset update matched:', result.matchedCount);
        console.log('Reset update modified:', result.modifiedCount);
        console.log('Saved password verification:', verification);

        res.status(200).json({
            success: true,
            message: 'Password reset successful!',
            diagnostic: verification
        });

    } catch (error) {
        console.error('Reset password error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to reset password'
        });
    }
};
// ==========================================
// EXPORT ALL CONTROLLERS
// ==========================================

module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateProfile,
    forgotPassword,
    resetPassword
};
