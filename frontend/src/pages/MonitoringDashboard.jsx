import {useEffect,useState} from 'react';
import api from '../api/axios.js';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {Users,UserCheck,UserX,Clock} from 'lucide-react';
import {todayPKT,downloadBlob} from '../utils/helpers.js';
export default function Monitoring(){
  const [date,setDate]=useState(todayPKT());
  const [s,setS]=useState(null);const [recs,setRecs]=useState([]);
  const [empId,setEmpId]=useState('');const [emps,setEmps]=useState([]);const [hist,setHist]=useState([]);
  const [month,setMonth]=useState({y:new Date().getFullYear(),m:new Date().getMonth()+1});const [msum,setMsum]=useState([]);
  useEffect(()=>{api.get('/employees').then(r=>setEmps(r.data));},[]);
  useEffect(()=>{(async()=>{
    const {data}=await api.get(`/dashboard/summary?date=${date}`);setS(data);
    const d2=await api.get(`/attendance/daily?date=${date}`);setRecs(d2.data.records);
    const m=await api.get(`/reports/monthly?year=${month.y}&month=${month.m}`);setMsum(m.data.summary);
    if(empId){const h=await api.get(`/attendance/employee/${empId}`);setHist(h.data);}
  })();},[date,month,empId]);
  const dl=async(kind)=>{const r=await api.get(`/reports/export/${kind}?type=daily&date=${date}`,{responseType:'blob'});downloadBlob(r.data,`daily_${date}.${kind==='excel'?'xlsx':'pdf'}`);};
  if(!s) return <p>Loading...</p>;
  return <div className="space-y-4">
    <div className="flex justify-between flex-wrap gap-2"><h2 className="text-xl font-bold">Monitoring Dashboard (Read-Only)</h2><div className="flex gap-2"><input type="date" value={date} onChange={e=>setDate(e.target.value)} className="input !w-auto"/><button onClick={()=>dl('excel')} className="btn-secondary">Excel</button><button onClick={()=>dl('pdf')} className="btn-secondary">PDF</button></div></div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatCard title="Active" value={s.totalActive} icon={Users} color="bg-blue-100 text-blue-700"/>
      <StatCard title="Present" value={s.present} icon={UserCheck} color="bg-green-100 text-green-700"/>
      <StatCard title="Absent" value={s.absent} icon={UserX} color="bg-red-100 text-red-700"/>
      <StatCard title="Late" value={s.late} icon={Clock} color="bg-amber-100 text-amber-700"/>
    </div>
    <div className="card p-4 overflow-auto"><h3 className="font-semibold mb-2">Attendance for {date} - {s.attendancePct}%</h3>
    <table className="data w-full"><thead><tr><th>Name</th><th>In</th><th>Out</th><th>Hrs</th><th>Status</th><th>Reason</th><th>Remarks</th></tr></thead><tbody>{recs.map(r=><tr key={r._id}><td>{r.employeeId?.fullName} ({r.employeeId?.employeeId})</td><td>{r.checkIn||'-'}</td><td>{r.checkOut||'-'}</td><td>{r.workingHours}</td><td><StatusBadge status={r.status}/></td><td>{r.absenceReason}</td><td>{r.remarks}</td></tr>)}</tbody></table></div>
    <div className="grid md:grid-cols-2 gap-4">
      <div className="card p-4"><h3 className="font-semibold mb-2">Employee History</h3><select value={empId} onChange={e=>setEmpId(e.target.value)} className="input mb-2"><option value="">Select employee</option>{emps.map(e=><option key={e._id} value={e._id}>{e.fullName}</option>)}</select>
      <div className="max-h-64 overflow-auto">{hist.map(h=><div key={h._id} className="text-sm border-b py-1 flex justify-between"><span>{h.dateOnly}</span><StatusBadge status={h.status}/></div>)}</div></div>
      <div className="card p-4"><h3 className="font-semibold mb-2">Monthly Summary {month.y}-{month.m}</h3><div className="max-h-64 overflow-auto"><table className="data w-full"><thead><tr><th>Name</th><th>P</th><th>A</th><th>L</th><th>%</th></tr></thead><tbody>{msum.map((x,i)=><tr key={i}><td>{x.name}</td><td>{x.p}</td><td>{x.a}</td><td>{x.l}</td><td>{x.pct}%</td></tr>)}</tbody></table></div></div>
    </div>
  </div>;
}