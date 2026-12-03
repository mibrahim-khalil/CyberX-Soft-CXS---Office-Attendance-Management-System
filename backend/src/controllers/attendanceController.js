import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import {asyncHandler} from '../middleware/errorHandler.js';
import {todayPKT,toUTCDate,monthRange} from '../utils/timezone.js';
import {calcHours} from '../utils/workingHours.js';
import {logAct} from '../utils/logger.js';
const STATUSES=['Present','Absent','Late','Half Day','Leave','Official Duty','Holiday'];
export const list=asyncHandler(async(req,res)=>{
  const {date,startDate,endDate,employeeId,status}=req.query;
  const f={};
  if(date) f.dateOnly=date;
  if(startDate&&endDate) f.dateOnly={$gte:startDate,$lte:endDate};
  if(employeeId) f.employeeId=employeeId;
  if(status) f.status=status;
  res.json(await Attendance.find(f).populate('employeeId').sort({dateOnly:-1}));
});
export const daily=asyncHandler(async(req,res)=>{
  const d=req.query.date||todayPKT();
  res.json({date:d,records:await Attendance.find({dateOnly:d}).populate('employeeId').sort({'employeeId.fullName':1})});
});
export const monthly=asyncHandler(async(req,res)=>{
  const y=parseInt(req.query.year)||new Date().getFullYear();
  const m=parseInt(req.query.month)||new Date().getMonth()+1;
  const {start,end}=monthRange(y,m);
  res.json({year:y,month:m,records:await Attendance.find({dateOnly:{$gte:start,$lte:end}}).populate('employeeId').sort({dateOnly:1})});
});
export const empHistory=asyncHandler(async(req,res)=>{
  const f={employeeId:req.params.id};
  const {startDate,endDate,year,month}=req.query;
  if(startDate&&endDate) f.dateOnly={$gte:startDate,$lte:endDate};
  else if(year&&month){const {start,end}=monthRange(parseInt(year),parseInt(month));f.dateOnly={$gte:start,$lte:end};}
  res.json(await Attendance.find(f).populate('employeeId').sort({dateOnly:-1}));
});
export const createOne=asyncHandler(async(req,res)=>{
  const {employeeId,date,checkIn='',checkOut='',status,absenceReason='',remarks=''}=req.body;
  if(!employeeId||!date||!status) return res.status(400).json({message:'employeeId, date, status required'});
  if(!STATUSES.includes(status)) return res.status(400).json({message:'Invalid status'});
  const emp=await Employee.findById(employeeId);
  if(!emp) return res.status(404).json({message:'Employee not found'});
  const exists=await Attendance.findOne({employeeId,dateOnly:date});
  if(exists) return res.status(409).json({message:'Duplicate record for date'});
  const rec=await Attendance.create({employeeId,date:toUTCDate(date),dateOnly:date,checkIn,checkOut,status,absenceReason,remarks,workingHours:calcHours(checkIn,checkOut),createdBy:req.user._id});
  await logAct(req.user._id,'ATT_CREATE',`${emp.employeeId}/${date}`,`Marked ${status}`);
  res.status(201).json(await rec.populate('employeeId'));
});
export const bulk=asyncHandler(async(req,res)=>{
  const {date,records}=req.body;
  if(!date||!Array.isArray(records)) return res.status(400).json({message:'date and records[] required'});
  const out=[];
  for(const it of records){
    const {employeeId,checkIn='',checkOut='',status,absenceReason='',remarks=''}=it;
    if(!employeeId||!status) continue;
    if(!STATUSES.includes(status)) continue;
    const emp=await Employee.findById(employeeId);
    if(!emp||!emp.isActive) continue;
    const wh=calcHours(checkIn,checkOut);
    const doc=await Attendance.findOneAndUpdate({employeeId,dateOnly:date},
      {employeeId,date:toUTCDate(date),dateOnly:date,checkIn,checkOut,status,absenceReason,remarks,workingHours:wh,updatedBy:req.user._id},
      {upsert:true,new:true,setDefaultsOnInsert:true});
    out.push(doc);
  }
  await logAct(req.user._id,'ATT_BULK',date,`Bulk saved ${out.length} records`);
  res.json({date,count:out.length,records:out});
});
export const updateOne=asyncHandler(async(req,res)=>{
  const rec=await Attendance.findById(req.params.id).populate('employeeId');
  if(!rec) return res.status(404).json({message:'Not found'});
  const {checkIn,checkOut,status,absenceReason,remarks}=req.body;
  if(status&&!STATUSES.includes(status)) return res.status(400).json({message:'Invalid status'});
  if(checkIn!==undefined) rec.checkIn=checkIn;
  if(checkOut!==undefined) rec.checkOut=checkOut;
  if(status) rec.status=status;
  if(absenceReason!==undefined) rec.absenceReason=absenceReason;
  if(remarks!==undefined) rec.remarks=remarks;
  rec.workingHours=calcHours(rec.checkIn,rec.checkOut);
  rec.updatedBy=req.user._id; await rec.save();
  await logAct(req.user._id,'ATT_UPDATE',`${rec.employeeId.employeeId}/${rec.dateOnly}`,`Updated to ${rec.status}`);
  res.json(rec);
});