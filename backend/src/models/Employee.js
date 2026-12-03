import mongoose from 'mongoose';
const s=new mongoose.Schema({
  employeeId:{type:String,required:true,unique:true},
  fullName:{type:String,required:true,trim:true},
  designation:{type:String,required:true,trim:true},
  department:{type:String,default:''},
  contactNumber:{type:String,default:''},
  email:{type:String,default:''},
  joiningDate:{type:Date,default:Date.now},
  isActive:{type:Boolean,default:true}
},{timestamps:true});
s.index({fullName:'text',employeeId:'text'});
export default mongoose.model('Employee',s);