import {useEffect,useState} from 'react';
import api from '../api/axios.js';
import {todayPKT,downloadBlob} from '../utils/helpers.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
export default function Reports(){
  const [type,setType]=useState('daily');
  const [date,setDate]=useState(todayPKT());
  const [month,setMonth]=useState(String(new Date().getMonth()+1));const [year,setYear]=useState(String(new Date().getFullYear()));
  const [empId,setEmpId]=useState('');const [emps,setEmps]=useState([]);
  const [daily,setDaily]=useState([]);const [monthly,setMonthly]=useState([]);
  const [range,setRange]=useState({start:todayPKT(),end:todayPKT()});
  useEffect(()=>{api.get('/employees').then(r=>setEmps(r.data));},[]);
  const load=async()=>{
    if(type==='daily'){const {data}=await api.get(`/reports/daily?date=${date}`);setDaily(data.records);}
    else if(type==='range'){const {data}=await api.get(`/attendance?startDate=${range.start}&endDate=${range.end}${empId?`&employeeId=${empId}`:''}`);setDaily(data);}
    else if(type==='employee'){const {data}=await api.get(`/attendance/employee/${empId}`);setDaily(data);}
    else {const {data}=await api.get(`/reports/monthly?year=${year}&month=${month}${empId?`&employeeId=${empId}`:''}`);setMonthly(data.summary);}
  };
  useEffect(()=>{if(type!=='employee'||empId)load();},[]);
  const backendExcel=async()=>{
    const q=type==='monthly'?`type=monthly&year=${year}&month=${month}`:`type=daily&date=${date}`;
    const res=await api.get(`/reports/export/excel?${q}`,{responseType:'blob'});downloadBlob(res.data,`report.xlsx`);
  };
  const backendPdf=async()=>{
    const q=type==='monthly'?`type=monthly&year=${year}&month=${month}`:`type=daily&date=${date}`;
    const res=await api.get(`/reports/export/pdf?${q}`,{responseType:'blob'});downloadBlob(res.data,`report.pdf`);
  };
  const frontendExcel=async()=>{
    const wb=new ExcelJS.Workbook();const ws=wb.addWorksheet('Report');
    if(type==='monthly'){ws.addRow(['EmpID','Name','WorkDays','P','A','L','Half','Leave','Hrs','%']);monthly.forEach(s=>ws.addRow([s.eid,s.name,s.wd,s.p,s.a,s.l,s.h,s.lv,s.hrs,s.pct]));}
    else{ws.addRow(['EmpID','Name','Date','In','Out','Hrs','Status','Reason','Remarks']);daily.forEach(r=>ws.addRow([r.employeeId?.employeeId,r.employeeId?.fullName,r.dateOnly,r.checkIn,r.checkOut,r.workingHours,r.status,r.absenceReason,r.remarks]));}
    const buf=await wb.xlsx.writeBuffer();downloadBlob(buf,'frontend_report.xlsx');
  };
  const frontendPdf=()=>{
    const doc=new jsPDF(type==='monthly'?'landscape':'landscape');
    doc.text(`Attendance Report - ${type}`,14,12);
    if(type==='monthly') autoTable(doc,{head:[['EmpID','Name','WD','P','A','L','Half','Leave','Hrs','%']],body:monthly.map(s=>[s.eid,s.name,s.wd,s.p,s.a,s.l,s.h,s.lv,s.hrs,s.pct])});
    else autoTable(doc,{head:[['EmpID','Name','Date','In','Out','Hrs','Status']],body:daily.map(r=>[r.employeeId?.employeeId,r.employeeId?.fullName,r.dateOnly,r.checkIn,r.checkOut,r.workingHours,r.status])});
    doc.save('frontend_report.pdf');
  };
  return <div className="space-y-3">
    <h2 className="text-xl font-bold">Attendance Reports</h2>
    <div className="card p-3 flex flex-wrap gap-2 items-end no-print">
      <div><label className="text-xs">Type</label><select value={type} onChange={e=>setType(e.target.value)} className="input"><option value="daily">Daily</option><option value="range">Date Range</option><option value="employee">Employee</option><option value="monthly">Monthly</option></select></div>
      {(type==='daily')&&<div><label className="text-xs">Date</label><input type="date" value={date} onChange={e=>setDate(e.target.value)} className="input"/></div>}
      {(type==='range')&&<><input type="date" value={range.start} onChange={e=>setRange({...range,start:e.target.value})} className="input !w-auto"/><input type="date" value={range.end} onChange={e=>setRange({...range,end:e.target.value})} className="input !w-auto"/></>}
      {(type==='monthly')&&<><input value={year} onChange={e=>setYear(e.target.value)} className="input !w-24" placeholder="Year"/><select value={month} onChange={e=>setMonth(e.target.value)} className="input !w-32">{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></>}
      {(type!=='daily')&&<select value={empId} onChange={e=>setEmpId(e.target.value)} className="input !w-48"><option value="">All Employees</option>{emps.map(e=><option key={e._id} value={e._id}>{e.fullName}</option>)}</select>}
      <button onClick={load} className="btn-primary">Generate</button>
      <button onClick={backendExcel} className="btn-secondary">Excel (Server)</button>
      <button onClick={backendPdf} className="btn-secondary">PDF (Server)</button>
      <button onClick={frontendExcel} className="btn-secondary">Excel (Client)</button>
      <button onClick={frontendPdf} className="btn-secondary">PDF (Client)</button>
      <button onClick={()=>window.print()} className="btn-secondary">Print</button>
    </div>
    {type==='monthly'?<div className="card overflow-auto"><table className="data w-full"><thead><tr><th>EmpID</th><th>Name</th><th>WD</th><th>P</th><th>A</th><th>Late</th><th>Half</th><th>Leave</th><th>Hrs</th><th>%</th></tr></thead><tbody>{monthly.map((s,i)=><tr key={i}><td>{s.eid}</td><td>{s.name}</td><td>{s.wd}</td><td>{s.p}</td><td>{s.a}</td><td>{s.l}</td><td>{s.h}</td><td>{s.lv}</td><td>{s.hrs}</td><td>{s.pct}%</td></tr>)}</tbody></table></div>
    :<div className="card overflow-auto"><table className="data w-full"><thead><tr><th>EmpID</th><th>Name</th><th>Date</th><th>In</th><th>Out</th><th>Hrs</th><th>Status</th><th>Reason</th><th>Remarks</th></tr></thead><tbody>{daily.map(r=><tr key={r._id}><td>{r.employeeId?.employeeId}</td><td>{r.employeeId?.fullName}</td><td>{r.dateOnly}</td><td>{r.checkIn||'-'}</td><td>{r.checkOut||'-'}</td><td>{r.workingHours}</td><td><StatusBadge status={r.status}/></td><td>{r.absenceReason}</td><td>{r.remarks}</td></tr>)}</tbody></table></div>}
  </div>;
}