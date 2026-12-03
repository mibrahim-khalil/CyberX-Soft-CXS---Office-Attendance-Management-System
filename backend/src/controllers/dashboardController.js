import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';
import ActivityLog from '../models/ActivityLog.js';
import {asyncHandler} from '../middleware/errorHandler.js';
import {todayPKT} from '../utils/timezone.js';
export const summary=asyncHandler(async(req,res)=>{
  const date=req.query.date||todayPKT();
  const active=await Employee.find({isActive:true});
  const total=active.length;
  const recs=await Attendance.find({dateOnly:date}).populate('employeeId');
  const c=s=>recs.filter(r=>r.status===s).length;
  const present=c('Present'),absent=c('Absent'),late=c('Late'),leave=c('Leave'),half=c('Half Day'),duty=c('Official Duty'),holiday=c('Holiday');
  const marked=recs.length;
  const attPct=total?parseFloat((((present+late+half*0.5+duty)/(total-holiday||1))*100).toFixed(1)):0;
  res.json({
    date,totalActive:total,present,absent,late,leave,halfDay:half,officialDuty:duty,holiday,marked,unmarked:total-marked,attendancePct:Math.max(0,Math.min(100,attPct)),
    chart:[{name:'Present',value:present},{name:'Absent',value:absent},{name:'Late',value:late},{name:'Half Day',value:half},{name:'Leave',value:leave},{name:'Official Duty',value:duty},{name:'Holiday',value:holiday}],
    absentList:recs.filter(r=>r.status==='Absent'),
    lateList:recs.filter(r=>r.status==='Late'),
    recent:await ActivityLog.find().populate('userId','name username').sort({timestamp:-1}).limit(10)
  });
});