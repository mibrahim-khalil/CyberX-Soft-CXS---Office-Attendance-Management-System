import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Power,
  Search,
  X,
  User,
  Briefcase,
  Building2,
  Phone,
  Mail,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Smartphone,
  Eye,
  EyeOff,
} from 'lucide-react';
import api from '../api/axios.js';

export default function Employees() {
  const [list, setList] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showCredModal, setShowCredModal] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);

  const [notification, setNotification] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // Form State for Add / Edit
  const [form, setForm] = useState({
    fullName: '',
    designation: '',
    department: '',
    contactNumber: '',
    email: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    // Login account details
    createLogin: true,
    username: '',
    password: '',
  });

  // Credentials State for Existing Employee
  const [credForm, setCredForm] = useState({ username: '', password: '' });

  const load = async () => {
    try {
      const { data } = await api.get(`/employees?search=${encodeURIComponent(search)}&status=${status}`);
      setList(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  const notify = (text, type = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification({ text: '', type: '' }), 4000);
  };

  const handleOpenAdd = () => {
    setSelectedEmp(null);
    setForm({
      fullName: '',
      designation: '',
      department: '',
      contactNumber: '',
      email: '',
      joiningDate: new Date().toISOString().slice(0, 10),
      createLogin: true,
      username: '',
      password: '',
    });
    setShowModal(true);
  };

  // Auto-generate suggested username when typing name
  const handleNameChange = (name) => {
    const suggested = name.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '');
    setForm((prev) => ({
      ...prev,
      fullName: name,
      username: prev.username || suggested,
    }));
  };

  // Save Employee
  const saveEmployee = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (selectedEmp) {
        await api.put(`/employees/${selectedEmp._id}`, form);
        notify(`Updated employee ${form.fullName}`);
      } else {
        const { data } = await api.post('/employees', form);
        notify(
          `Registered ${data.employee.fullName}! ${
            data.userAccount ? `Login ready: ${data.userAccount.username}` : ''
          }`
        );
      }
      setShowModal(false);
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Error saving employee', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Quick Set Password for existing employee
  const saveCredentials = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/employees/${selectedEmp._id}/credentials`, credForm);
      notify(`Login credentials saved for ${selectedEmp.fullName}!`);
      setShowCredModal(false);
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Error updating credentials', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (r) => {
    await api.patch(`/employees/${r._id}/status`, { isActive: !r.isActive });
    notify(`${r.fullName} status updated`);
    load();
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="text-blue-600" size={24} />
            Employee Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Add staff and create their mobile phone login in a single step
          </p>
        </div>
        <button onClick={handleOpenAdd} className="btn-primary shadow-sm hover:shadow-md">
          <Plus size={18} /> Add New Employee
        </button>
      </div>

      {/* Notifications */}
      {notification.text && (
        <div
          className={`flex items-center gap-2 p-3 text-xs sm:text-sm rounded-xl border animate-fade-in ${
            notification.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {notification.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{notification.text}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              placeholder="Search employee name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              className="input !pl-9 text-xs"
            />
          </div>
          <button onClick={load} className="btn-secondary !py-2 text-xs">
            Search
          </button>
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="input !w-auto text-xs"
        >
          <option value="all">All Employees</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      {/* Employees Table */}
      <div className="card overflow-x-auto border border-slate-100 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-semibold border-b border-slate-100">
            <tr>
              <th className="py-3 px-4">Employee</th>
              <th className="py-3 px-4">Designation</th>
              <th className="py-3 px-4">Phone Login Account</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {list.map((r) => (
              <tr key={r._id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                      {r.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 leading-tight">{r.fullName}</p>
                      <span className="text-[11px] font-mono text-slate-400">{r.employeeId}</span>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-xs font-medium text-slate-600">
                  {r.designation} <span className="text-slate-400 font-normal">({r.department || 'General'})</span>
                </td>
                {/* Phone Login Credential Status */}
                <td className="py-3 px-4 text-xs">
                  {r.loginAccount ? (
                    <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg w-fit">
                      <Smartphone size={13} />
                      <span>
                        Username: <strong>{r.loginAccount.username}</strong>
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedEmp(r);
                        setCredForm({
                          username: r.fullName.toLowerCase().replace(/\s+/g, '.'),
                          password: '',
                        });
                        setShowCredModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-800 text-xs font-semibold flex items-center gap-1 hover:underline"
                    >
                      <KeyRound size={13} /> Create Phone Login
                    </button>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                      r.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {r.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    {/* Reset Password Button */}
                    <button
                      title="Set / Reset Phone Password"
                      onClick={() => {
                        setSelectedEmp(r);
                        setCredForm({
                          username: r.loginAccount?.username || r.fullName.toLowerCase().replace(/\s+/g, '.'),
                          password: '',
                        });
                        setShowCredModal(true);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50"
                    >
                      <KeyRound size={14} />
                    </button>
                    {/* Edit Profile */}
                    <button
                      title="Edit Profile"
                      onClick={() => {
                        setSelectedEmp(r);
                        setForm({
                          fullName: r.fullName,
                          designation: r.designation,
                          department: r.department || '',
                          contactNumber: r.contactNumber || '',
                          email: r.email || '',
                          joiningDate: r.joiningDate?.slice(0, 10) || '',
                          createLogin: false,
                          username: '',
                          password: '',
                        });
                        setShowModal(true);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50"
                    >
                      <Pencil size={14} />
                    </button>
                    {/* Toggle Active */}
                    <button
                      title="Toggle Active Status"
                      onClick={() => toggleStatus(r)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Power size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ======================================================== */}
      {/* 1-STEP ADD / EDIT EMPLOYEE MODAL */}
      {/* ======================================================== */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-base">
                  {selectedEmp ? `Edit ${selectedEmp.fullName}` : 'Add New Employee & Create Login'}
                </h3>
                <p className="text-xs text-slate-400">Fill details and set their phone login credentials</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveEmployee} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              {/* Employee Details */}
              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <User size={13} className="text-slate-400" /> Full Name*
                </label>
                <input
                  required
                  placeholder="e.g. Ali Khan"
                  className="input !text-sm"
                  value={form.fullName}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Briefcase size={13} className="text-slate-400" /> Designation*
                  </label>
                  <input
                    required
                    placeholder="e.g. Developer"
                    className="input !text-sm"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Building2 size={13} className="text-slate-400" /> Department
                  </label>
                  <input
                    placeholder="e.g. Tech"
                    className="input !text-sm"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Phone size={13} className="text-slate-400" /> Phone Number
                  </label>
                  <input
                    placeholder="0300-1234567"
                    className="input !text-sm"
                    value={form.contactNumber}
                    onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Calendar size={13} className="text-slate-400" /> Date of Joining
                  </label>
                  <input
                    type="date"
                    className="input !text-sm"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  />
                </div>
              </div>

              {/* ---------------------------------------------------- */}
              {/* PHONE LOGIN CREDENTIALS SECTION (1-STEP CREATION) */}
              {/* ---------------------------------------------------- */}
              {!selectedEmp && (
                <div className="p-4 bg-blue-50/60 border border-blue-200/80 rounded-xl space-y-3">
                  <div className="flex items-center gap-2">
                    <Smartphone size={17} className="text-blue-600" />
                    <span className="text-xs font-bold text-blue-900">
                      Create Mobile Phone Login Credentials
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-700/80">
                    Give this username and password to the employee so they can mark attendance on their phone.
                  </p>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[11px] font-bold text-blue-950 block mb-1">
                        Login Username*
                      </label>
                      <input
                        required={form.createLogin}
                        placeholder="e.g. ali.khan"
                        className="input !bg-white font-mono !text-xs"
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-blue-950 block mb-1">
                        Initial Password*
                      </label>
                      <input
                        required={form.createLogin}
                        type="text"
                        placeholder="e.g. 123456"
                        className="input !bg-white font-mono !text-xs font-semibold text-slate-800"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary !py-2 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary !py-2 text-xs">
                  {saving ? 'Saving...' : selectedEmp ? 'Update Details' : 'Save Employee & Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* QUICK RESET / SET PASSWORD MODAL FOR EXISTING EMPLOYEE */}
      {/* ======================================================== */}
      {showCredModal && selectedEmp && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={saveCredentials}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4 border border-slate-100"
          >
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <KeyRound size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Phone Login Credentials</h3>
                <p className="text-xs text-slate-400">For {selectedEmp.fullName}</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 mb-1 block">Username*</label>
              <input
                required
                className="input font-mono !text-xs"
                value={credForm.username}
                onChange={(e) => setCredForm({ ...credForm, username: e.target.value })}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 mb-1 block">New Password*</label>
              <div className="relative">
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  placeholder="Set password (e.g. 123456)"
                  className="input pr-10 font-mono !text-xs"
                  value={credForm.password}
                  onChange={(e) => setCredForm({ ...credForm, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-2.5 text-slate-400"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCredModal(false)}
                className="btn-secondary !py-2 text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary !py-2 text-xs">
                {saving ? 'Saving...' : 'Save Credentials'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}