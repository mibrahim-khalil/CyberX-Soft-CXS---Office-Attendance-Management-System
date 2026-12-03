import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'incharge', 'employee'], default: 'employee' },
    employeeRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.methods.matchPassword = function (p) {
  return bcrypt.compare(p, this.passwordHash);
};

userSchema.methods.toJSON = function () {
  const o = this.toObject();
  delete o.passwordHash;
  return o;
};

export const hashPass = async (p) => {
  const s = await bcrypt.genSalt(10);
  return bcrypt.hash(p, 10);
};

export default mongoose.model('User', userSchema);