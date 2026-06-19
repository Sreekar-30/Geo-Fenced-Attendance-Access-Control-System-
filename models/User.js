const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    // 📧 Email
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },

    // 🔒 Password
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
    },

    // 🌐 Allowed IP
    allowedIP: {
      type: String,
      required: true,
    },

    // 📍 Allowed Location (Geo Restriction)
    allowedLocation: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90,
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180,
      },
      radius: {
        type: Number,
        default: 100, // 🔥 YOUR REQUIREMENT: 100 meters
        min: 1,
      },
    },
  },
  { timestamps: true }
);


// 🔐 HASH PASSWORD BEFORE SAVE
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});


// 🔑 COMPARE PASSWORD METHOD
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};


// 📦 EXPORT MODEL
module.exports = mongoose.model('User', userSchema);