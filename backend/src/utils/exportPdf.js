import PDFDocument from 'pdfkit';
function header(doc,title,sub){
  doc.fontSize(16).fillColor('#1e3a8a').text(title,{align:'center'});
  doc.fontSize(10).fillColor('#555').text(sub,{align:'center'}); doc.moveDown();
}
export function dailyPdf(res,records,meta){
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename=daily_${meta.date}.pdf`);
  const doc=new PDFDocument({size:'A4',layout:'landscape',margin:30});
  doc.pipe(res); header(doc,'Office Attendance - Daily Report',`Date: ${meta.date}`);
  doc.fontSize(8).fillColor('#000');
  const cols=['Emp ID','Name','In','Out','Hrs','Status','Reason'];
  doc.font('Helvetica-Bold').text(cols.join('   |   ')); doc.moveTo(30,doc.y+2).lineTo(810,doc.y+2).stroke(); doc.moveDown(0.5); doc.font('Helvetica');
  records.forEach(r=>{doc.text(`${r.employeeId?.employeeId||''} | ${r.employeeId?.fullName||''} | ${r.checkIn||'-'} | ${r.checkOut||'-'} | ${r.workingHours} | ${r.status} | ${r.absenceReason||''} | ${r.remarks||''}`);});
  doc.end();
}
export function monthlyPdf(res,summary,meta){
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename=monthly_${meta.year}_${meta.month}.pdf`);
  const doc=new PDFDocument({size:'A4',layout:'landscape',margin:30});
  doc.pipe(res); header(doc,'Office Attendance - Monthly Summary',`Month: ${meta.year}-${meta.month}`);
  doc.fontSize(9).font('Helvetica-Bold').text('EmpID | Name | WorkDays | P | A | L | Half | Leave | Hrs | %'); doc.font('Helvetica');
  summary.forEach(s=>doc.text(`${s.eid} | ${s.name} | ${s.wd} | ${s.p} | ${s.a} | ${s.l} | ${s.h} | ${s.lv} | ${s.hrs} | ${s.pct}%`));
  doc.end();
}