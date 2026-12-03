import mongoose from 'mongoose';
const s=new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  action:{type:String,required:true},
  affectedRecord:{type:String,default:''},
  description:{type:String,default:''},
  timestamp:{type:Date,default:Date.now}
});
export default mongoose.model('ActivityLog',s);