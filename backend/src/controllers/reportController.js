import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import {asyncHandler} from '../middleware/errorHandler.js';
import {todayPKT,monthRange} from '../utils/timezone.js';
import {dailyExcel,monthlyExcel} from '../utils/exportExcel.js';
import {dailyPdf,monthlyPdf} from '../utils/exportPdf.js';
async function monthlySummary(year,month,empId){
  const {start,end}=monthRange(year,month);
  const f={dateOnly:{$gte:start,$lte:end}}; if(empId) f.employeeId=empId;
  const recs=await Attendance.find(f).populate('employeeId');
  const emps=empId?[await Employee.findById(empId)]:await Employee.find();
  return emps.filter(Boolean).map(e=>{
    const r=recs.filter(x=>String(x.employeeId?._id||x.employeeId)===String(e._id));
    const c=s=>r.filter(x=>x.status===s).length;
    const p=c('Present'),a=c('Absent'),l=c('Late'),h=c('Half Day'),lv=c('Leave'),d=c('Official Duty'),hol=c('Holiday');
    const hrs=parseFloat(r.reduce((s,x)=>s+(x.workingHours||0),0).toFixed(2));
    const denom=r.length-hol;
    const pct=denom>0?parseFloat((((p+l+h*0.5+d)/denom)*100).toFixed(1)):0;
    return {eid:e.employeeId,name:e.fullName,wd:r.length,p,a,l,h,lv,d,hol,hrs,pct,employee:e._id};
  });
}
export const dailyReport=asyncHandler(async(req,res)=>{
  const date=req.query.date||todayPKT();
  res.json({date,records:await Attendance.find({dateOnly:date}).populate('employeeId').sort({dateOnly:1})});
});
export const monthlyReport=asyncHandler(async(req,res)=>{
  const y=parseInt(req.query.year),m=parseInt(req.query.month);
  if(!y||!m) return res.status(400).json({message:'year & month required'});
  res.json({year:y,month:m,summary:await monthlySummary(y,m,req.query.employeeId||null)});
});
export const exportExcel=asyncHandler(async(req,res)=>{
  const {type='daily',date,year,month,employeeId}=req.query;
  if(type==='monthly'){const s=await monthlySummary(parseInt(year),parseInt(month),employeeId||null);return monthlyExcel(res,s,{year,month});}
  const d=date||todayPKT();
  const recs=await Attendance.find({dateOnly:d,...(employeeId?{employeeId}:{})}).populate('employeeId');
  return dailyExcel(res,recs,{date:d});
});
export const exportPdf=asyncHandler(async(req,res)=>{
  const {type='daily',date,year,month,employeeId}=req.query;
  if(type==='monthly'){const s=await monthlySummary(parseInt(year),parseInt(month),employeeId||null);return monthlyPdf(res,s,{year,month});}
  const d=date||todayPKT();
  const recs=await Attendance.find({dateOnly:d,...(employeeId?{employeeId}:{})}).populate('employeeId');
  return dailyPdf(res,recs,{date:d});
});