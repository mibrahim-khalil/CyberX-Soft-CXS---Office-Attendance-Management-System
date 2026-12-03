import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from './errorHandler.js';
export const protect = asyncHandler(async (req,res,next)=>{
  let token;
  if(req.headers.authorization?.startsWith('Bearer')) token=req.headers.authorization.split(' ')[1];
  if(!token) return res.status(401).json({message:'Not authorized, no token'});
  try{
    const dec = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(dec.id).select('-passwordHash');
    if(!user || !user.isActive) return res.status(401).json({message:'Account disabled'});
    req.user=user; next();
  }catch{ return res.status(401).json({message:'Token invalid'}); }
});
export const authorize = (...roles)=>(req,res,next)=>{
  if(!roles.includes(req.user.role)) return res.status(403).json({message:'Forbidden: insufficient permission'});
  next();
};