const map={Present:'bg-green-100 text-green-700',Absent:'bg-red-100 text-red-700',Late:'bg-amber-100 text-amber-700','Half Day':'bg-purple-100 text-purple-700',Leave:'bg-blue-100 text-blue-700','Official Duty':'bg-indigo-100 text-indigo-700',Holiday:'bg-gray-200 text-gray-600'};
export default function StatusBadge({status}){
  return <span className={`px-2 py-1 rounded-full text-xs font-medium ${map[status]||'bg-gray-100'}`}>{status}</span>;
}