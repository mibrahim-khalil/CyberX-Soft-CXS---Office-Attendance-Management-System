import dotenv from 'dotenv'; dotenv.config();
import {connectDB} from '../config/db.js';
import User,{hashPass} from '../models/User.js';
const run=async()=>{
  await connectDB();
  const {ADMIN_NAME='Administrator',ADMIN_EMAIL='admin@office.com',ADMIN_USERNAME='admin',ADMIN_PASSWORD='Admin@123'}=process.env;
  let admin=await User.findOne({$or:[{email:ADMIN_EMAIL},{username:ADMIN_USERNAME}]});
  if(!admin){
    admin=await User.create({name:ADMIN_NAME,email:ADMIN_EMAIL.toLowerCase(),username:ADMIN_USERNAME,passwordHash:await hashPass(ADMIN_PASSWORD),role:'admin',isActive:true});
    console.log('Admin created:',ADMIN_USERNAME,ADMIN_PASSWORD);
  } else console.log('Admin exists:',admin.username);
  process.exit(0);
};
run();