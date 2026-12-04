import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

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
    fullName: {
      type: String,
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
    password: {
      type: String
    },
    passwordHash: {
      type: String
    },
    role: {
      type: String,
      enum: ['admin', 'incharge', 'manager', 'hr', 'employee'],
      default: 'employee',
      lowercase: true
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
    strict: false
  }
);

userSchema.pre('save', async function (next) {
  let pass = this.password || this.passwordHash;
  if (!pass) return next();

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

userSchema.methods.matchPassword = async function (candidatePassword) {
  if (!candidatePassword) return false;

  let hash =
    this.passwordHash ||
    this.password ||
    this._doc?.passwordHash ||
    this._doc?.password;

  if (!hash && this._id) {
    const raw = await mongoose
      .model('User')
      .findById(this._id)
      .select('+password +passwordHash')
      .lean();
    hash = raw?.passwordHash || raw?.password;
  }

  if (!hash || typeof hash !== 'string') {
    return false;
  }

  if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
    return bcrypt.compare(candidatePassword, hash);
  }

  // Plain-text auto-upgrade fallback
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