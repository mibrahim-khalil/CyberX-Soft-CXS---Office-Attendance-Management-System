import {useEffect,useState} from 'react';
import api from '../api/axios.js';
export default function Users(){
  const [list,setList]=useState([]);const [show,setShow]=useState(false);
  const [form,setForm]=useState({name:'',email:'',username:'',password:'',role:'incharge'});const [edit,setEdit]=useState(null);
  const load=async()=>{const {data}=await api.get('/users');setList(data);};
  useEffect(()=>{load();},[]);
  const save=async e=>{e.preventDefault();if(edit) await api.put(`/users/${edit._id}`,form);else await api.post('/users',form);setShow(false);setEdit(null);setForm({name:'',email:'',username:'',password:'',role:'incharge'});load();};
  return <div className="space-y-3">
    <div className="flex justify-between"><h2 className="text-xl font-bold">User Management</h2><button onClick={()=>setShow(true)} className="btn-primary">Create In-charge</button></div>
    <div className="card overflow-auto"><table className="data w-full"><thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Active</th><th>Action</th></tr></thead>
    <tbody>{list.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.username}</td><td>{u.email}</td><td>{u.role}</td><td>{u.isActive?'Yes':'No'}</td>
    <td className="flex gap-2"><button onClick={()=>{setEdit(u);setForm({name:u.name,email:u.email,username:u.username,password:'',role:u.role});setShow(true);}} className="btn-secondary">Edit / Reset PW</button><button onClick={async()=>{await api.patch(`/users/${u._id}/status`,{isActive:!u.isActive});load();}} className="btn-secondary">{u.isActive?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div>
    {show&&<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4"><form onSubmit={save} className="card p-6 w-full max-w-md space-y-2"><h3 className="font-bold">{edit?'Edit':'Create'} User</h3>
      <input required placeholder="Name" className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
      <input required placeholder="Email" className="input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
      <input required placeholder="Username" className="input" value={form.username} onChange={e=>setForm({...form,username:e.target.value})}/>
      <input type="password" placeholder={edit?'New password (leave blank to keep)':'Password'} className="input" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required={!edit}/>
      <select value={form.role} onChange={e=>setForm({...form,role:e.target.value})} className="input"><option value="incharge">incharge</option><option value="admin">admin</option></select>
      <div className="flex justify-end gap-2"><button type="button" onClick={()=>setShow(false)} className="btn-secondary">Cancel</button><button className="btn-primary">Save</button></div></form></div>}
  </div>;
}