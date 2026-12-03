import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Export helper functions required by authController.js
export const hashPass = async (password) => {
  if (!password) return '';
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const comparePass = async (enteredPassword, hashedPassword) => {
  if (!enteredPassword || !hashedPassword) return false;
  return bcrypt.compare(enteredPassword, hashedPassword);
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    // Both fields supported for seamless database backward compatibility
    password: {
      type: String
    },
    passwordHash: {
      type: String
    },
    role: {
      type: String,
      enum: ['admin', 'incharge', 'employee'],
      default: 'employee'
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    strict: false // Allows documents with existing schema variations to load without stripping fields
  }
);

// Pre-save hook: keeps password and passwordHash in sync and hashed
userSchema.pre('save', async function (next) {
  let pass = this.password || this.passwordHash;
  if (!pass) return next();

  // If password was modified or either field is plain text
  if (this.isModified('password') || this.isModified('passwordHash')) {
    if (
      typeof pass === 'string' &&
      (pass.startsWith('$2a$') || pass.startsWith('$2b$') || pass.startsWith('$2y$'))
    ) {
      this.password = pass;
      this.passwordHash = pass;
      return next();
    }

    try {
      const salt = await bcrypt.genSalt(10);
      const hashed = await bcrypt.hash(pass, salt);
      this.password = hashed;
      this.passwordHash = hashed;
      next();
    } catch (err) {
      next(err);
    }
  } else {
    next();
  }
});

// Safe password verification: handles passwordHash, password, and plain-text fallback
userSchema.methods.matchPassword = async function (candidatePassword) {
  if (!candidatePassword) return false;

  // Retrieve hash from any available source on the document
  let hash =
    this.passwordHash ||
    this.password ||
    this._doc?.passwordHash ||
    this._doc?.password;

  // If hash is not loaded on this instance, fetch directly from DB
  if (!hash && this._id) {
    const raw = await mongoose
      .model('User')
      .findById(this._id)
      .select('+password +passwordHash')
      .lean();
    hash = raw?.passwordHash || raw?.password;
  }

  // Guard against undefined to prevent bcrypt from crashing
  if (!hash || typeof hash !== 'string') {
    return false;
  }

  // Standard bcrypt comparison
  if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
    return bcrypt.compare(candidatePassword, hash);
  }

  // Plain-text fallback: auto-upgrade to bcrypt hash
  if (candidatePassword === hash) {
    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(candidatePassword, salt);
    this.password = newHash;
    this.passwordHash = newHash;
    await this.save();
    return true;
  }

  return false;
};

userSchema.methods.comparePassword = userSchema.methods.matchPassword;
userSchema.statics.hashPass = hashPass;

const User = mongoose.model('User', userSchema);

export { User };
export default User;