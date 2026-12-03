export const todayPKT=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const downloadBlob=(data,filename)=>{const url=URL.createObjectURL(new Blob([data]));const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);};
export const STATUSES=['Present','Absent','Late','Half Day','Leave','Official Duty','Holiday'];
export const REASONS=['','Sick Leave','Personal Reason','Family Emergency','Not Informed','Other'];