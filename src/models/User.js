
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({

    fullName: {
        type: String,
        required: true,
        trim: true
    },

    phone: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        minlength: 8,
        select: false
    },

    PRN: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    year: {
        type: String,
        required: true,
        trim: true
    },

    course: {
        type: String,
        required: true,
        trim: true
    },

    role: {
        type: String,
        enum: ['student', 'admin'],
        default: 'student'
    },

    isActive: {
        type: Boolean,
        default: true
    },

    // PASSWORD RESET FIELDS
    resetPasswordToken: {
        type: String,
        default: undefined,
        select: false
    },

    resetPasswordExpires: {
        type: Date,
        default: undefined,
        select: false
    }

}, {
    timestamps: true
});


// Hash password before saving
userSchema.pre('save', async function () {

    if (!this.isModified('password')) {
        return;
    }

    this.password = await bcrypt.hash(this.password, 12);

});


// Compare entered password with stored hash
userSchema.methods.comparePassword = async function (enteredPassword) {

    return await bcrypt.compare(enteredPassword, this.password);

};


const User = mongoose.model('User', userSchema);

module.exports = User;
