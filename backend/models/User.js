/**
 * ============================================================
 * VidyaVahan — User Model
 * ============================================================
 * Supports role-based access control:
 * - admin: Full access, can manage users
 * - district_officer: Can view all district analytics
 * - block_officer: Can upload CSVs and view block-level data
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password in queries by default
    },
    role: {
      type: String,
      enum: {
        values: ['admin', 'district_officer', 'block_officer'],
        message: '{VALUE} is not a valid role',
      },
      default: 'block_officer',
    },
    district: {
      type: String,
      trim: true,
      default: '',
    },
    block: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

/**
 * PRE-SAVE HOOK: Hash password before storing
 * Uses bcrypt with 12 salt rounds for security
 */
userSchema.pre('save', async function (next) {
  // Only hash if password is modified (not on every save)
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/**
 * INSTANCE METHOD: Compare candidate password with stored hash
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
