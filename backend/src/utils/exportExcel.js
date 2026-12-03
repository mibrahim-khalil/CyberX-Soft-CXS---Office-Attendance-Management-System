import ExcelJS from 'exceljs';
export async function dailyExcel(res,records,meta){
  const wb=new ExcelJS.Workbook(); const ws=wb.addWorksheet('Daily');
  ws.columns=[{header:'Employee ID',key:'eid',width:14},{header:'Name',key:'name',width:22},{header:'Date',key:'date',width:12},{header:'Check-In',key:'in',width:10},{header:'Check-Out',key:'out',width:10},{header:'Hours',key:'hrs',width:8},{header:'Status',key:'st',width:14},{header:'Reason',key:'rs',width:18},{header:'Remarks',key:'rm',width:22}];
  ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}}; ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1E40AF'}};
  records.forEach(r=>ws.addRow({eid:r.employeeId?.employeeId||'',name:r.employeeId?.fullName||'',date:r.dateOnly,in:r.checkIn,out:r.checkOut,hrs:r.workingHours,st:r.status,rs:r.absenceReason,rm:r.remarks}));
  res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition',`attachment; filename=daily_${meta.date}.xlsx`);
  await wb.xlsx.write(res); res.end();
}
export async function monthlyExcel(res,summary,meta){
  const wb=new ExcelJS.Workbook(); const ws=wb.addWorksheet('Monthly');
  ws.columns=[{header:'Employee ID',key:'eid',width:14},{header:'Name',key:'name',width:22},{header:'Work Days',key:'wd',width:10},{header:'Present',key:'p',width:9},{header:'Absent',key:'a',width:9},{header:'Late',key:'l',width:8},{header:'Half',key:'h',width:8},{header:'Leave',key:'lv',width:8},{header:'Duty',key:'d',width:8},{header:'Hours',key:'hrs',width:9},{header:'% Att',key:'pct',width:9}];
  ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}}; ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1E40AF'}};
  summary.forEach(s=>ws.addRow(s));
  res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition',`attachment; filename=monthly_${meta.year}_${meta.month}.xlsx`);
  await wb.xlsx.write(res); res.end();
}