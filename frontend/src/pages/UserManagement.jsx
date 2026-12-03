import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Key,
  Shield,
  Search,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  UserCheck,
  Briefcase,
  X,
  Mail,
  User as UserIcon,
  Sparkles
} from 'lucide-react';
import api from '../api/axios.js';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    mode: 'employee', // 'employee' or 'standalone'
    employeeId: '',
    name: '',
    username: '',
    email: '',
    password: '',
    role: 'employee'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, empRes] = await Promise.all([
        api.get('/users').catch(() => ({ data: { users: [] } })),
        api.get('/employees').catch(() => ({ data: { employees: [] } }))
      ]);

      setUsers(usersRes.data?.users || usersRes.data || []);
      setEmployees(empRes.data?.employees || empRes.data || []);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Quick Password Generator
  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    let pass = 'Cxs#';
    for (let i = 0; i < 5; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pass;
  };

  const handleOpenCreate = () => {
    const initialPass = generateRandomPassword();
    setFormData({
      mode: 'employee',
      employeeId: '',
      name: '',
      username: '',
      email: '',
      password: initialPass,
      role: 'employee'
    });
    setShowPassword(true);
    setStatusMessage({ type: '', text: '' });
    setShowCreateModal(true);
  };

  // When admin selects an employee from the dropdown
  const handleSelectEmployee = (empId) => {
    const emp = employees.find((e) => (e._id || e.id) === empId);
    if (emp) {
      const baseName = emp.fullName || emp.name || '';
      const email = emp.email || '';
      let suggestedUsername = email.includes('@')
        ? email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '')
        : baseName.toLowerCase().replace(/[^a-z0-9]/g, '');

      if (!suggestedUsername) {
        suggestedUsername = `user${Math.floor(1000 + Math.random() * 9000)}`;
      }

      setFormData((prev) => ({
        ...prev,
        employeeId: empId,
        name: baseName,
        email: email,
        username: suggestedUsername,
        role: 'employee'
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        employeeId: '',
        name: '',
        username: '',
        email: ''
      }));
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage({ type: '', text: '' });

    try {
      const payload = {
        name: formData.name,
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        employeeId: formData.mode === 'employee' ? formData.employeeId : null
      };

      const res = await api.post('/users', payload);
      if (res.data?.success || res.status === 201 || res.status === 200) {
        setStatusMessage({
          type: 'success',
          text: `Account for ${formData.name} created successfully!`
        });
        await fetchData();
        setTimeout(() => {
          setShowCreateModal(false);
          setStatusMessage({ type: '', text: '' });
        }, 1200);
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to create user account'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReset = (user) => {
    setSelectedUser(user);
    setResetPasswordVal(generateRandomPassword());
    setShowResetModal(true);
    setStatusMessage({ type: '', text: '' });
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitting(true);
    try {
      await api.put(`/users/${selectedUser._id || selectedUser.id}/reset-password`, {
        password: resetPasswordVal
      });
      setStatusMessage({ type: 'success', text: 'Password reset successfully!' });
      setTimeout(() => {
        setShowResetModal(false);
        setStatusMessage({ type: '', text: '' });
      }, 1200);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to reset password'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (user) => {
    try {
      await api.patch(`/users/${user._id || user.id}/toggle-status`);
      fetchData();
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  const handleCopyCredentials = (uname, pass) => {
    const textToCopy = `CyberX Attendance Portal Credentials:\nPortal: ${window.location.origin}/login\nUsername: ${uname}\nPassword: ${pass}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2000);
  };

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole =
      roleFilter === 'ALL' || (u.role || '').toLowerCase() === roleFilter.toLowerCase();

    return matchesSearch && matchesRole;
  });

  // Calculate unassigned employees (staff members who have not yet received login credentials)
  const assignedEmpIds = new Set(
    users.map((u) => (typeof u.employeeId === 'object' ? u.employeeId?._id : u.employeeId)).filter(Boolean)
  );
  const unassignedEmployees = employees.filter((emp) => !assignedEmpIds.has(emp._id || emp.id));

  return (
    <div className="w-full space-y-6 pb-12 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Users</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{users.length}</h3>
            <p className="text-xs text-slate-400 mt-0.5">System accounts</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Employees</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              {users.filter((u) => u.role === 'employee' && u.isActive !== false).length}
            </h3>
            <p className="text-xs text-emerald-600 mt-0.5">Staff portal enabled</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Administrators</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              {users.filter((u) => u.role === 'admin' || u.role === 'incharge').length}
            </h3>
            <p className="text-xs text-indigo-600 mt-0.5">Admins & In-charges</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Logins</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{unassignedEmployees.length}</h3>
            <p className="text-xs text-amber-600 mt-0.5">Staff without login</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Briefcase className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* TOOLBAR CONTROLS */}
      <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search name, username, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-700"
          />
        </div>

        {/* Role Filters & Add Button */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'EMPLOYEE', 'INCHARGE', 'ADMIN'].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  roleFilter === r
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {r === 'ALL' ? 'All Roles' : r.charAt(0) + r.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2 bg-[#0b132b] text-white rounded-xl text-sm font-semibold hover:bg-[#1c2541] transition-all shadow-sm active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create User Login</span>
          </button>
        </div>
      </div>

      {/* USER LIST TABLE */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-xs font-semibold uppercase text-slate-400 tracking-wider">
              <tr>
                <th className="py-4 px-6">User / Account</th>
                <th className="py-4 px-6">Linked Staff</th>
                <th className="py-4 px-6">Email</th>
                <th className="py-4 px-6">Role</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    Loading user accounts...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    No user accounts match your search.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const linkedEmp = u.employeeId;
                  const empName = linkedEmp?.fullName || linkedEmp?.name;
                  const empCode = linkedEmp?.employeeCode;

                  return (
                    <tr key={u._id || u.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* User Info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center">
                            {(u.name || 'U').substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{u.name}</p>
                            <p className="text-xs text-slate-400">@{u.username}</p>
                          </div>
                        </div>
                      </td>

                      {/* Linked Employee */}
                      <td className="py-4 px-6">
                        {empName ? (
                          <div>
                            <p className="font-medium text-slate-800 text-xs">{empName}</p>
                            <p className="text-[11px] text-slate-400">
                              {empCode ? `ID: ${empCode}` : linkedEmp?.department || 'Staff Profile'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Standalone Account</span>
                        )}
                      </td>

                      {/* Email */}
                      <td className="py-4 px-6 text-slate-600 font-mono text-xs">{u.email}</td>

                      {/* Role */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            u.role === 'admin'
                              ? 'bg-purple-50 text-purple-700 border border-purple-200/60'
                              : u.role === 'incharge'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                              : 'bg-blue-50 text-blue-700 border border-blue-200/60'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            u.isActive !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                              : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.isActive !== false ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                          {u.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenReset(u)}
                            title="Reset Password & Copy"
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
                          >
                            <Key className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(u)}
                            title={u.isActive !== false ? 'Deactivate' : 'Activate'}
                            className={`p-1.5 hover:bg-slate-100 rounded-lg transition-colors ${
                              u.isActive !== false
                                ? 'text-rose-500 hover:text-rose-700'
                                : 'text-emerald-600 hover:text-emerald-800'
                            }`}
                          >
                            {u.isActive !== false ? (
                              <XCircle className="w-4 h-4" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: CREATE USER LOGIN */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0b132b] text-white flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Create Employee Login</h3>
                  <p className="text-xs text-slate-400">Provide portal access to staff or in-charges</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/60 flex items-center justify-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4">
              {/* Status Message */}
              {statusMessage.text && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    statusMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {/* Account Type Toggle */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((p) => ({ ...p, mode: 'employee', role: 'employee' }));
                    }}
                    className={`py-2 rounded-lg transition-all ${
                      formData.mode === 'employee'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Staff Employee Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((p) => ({
                        ...p,
                        mode: 'standalone',
                        employeeId: '',
                        role: 'admin'
                      }));
                    }}
                    className={`py-2 rounded-lg transition-all ${
                      formData.mode === 'standalone'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Admin / In-charge
                  </button>
                </div>
              </div>

              {/* Link to Staff Member */}
              {formData.mode === 'employee' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Select Staff Member *
                  </label>
                  <select
                    value={formData.employeeId}
                    onChange={(e) => handleSelectEmployee(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                  >
                    <option value="">-- Choose an employee from directory --</option>
                    {employees.map((emp) => {
                      const id = emp._id || emp.id;
                      const hasAccount = assignedEmpIds.has(id);
                      return (
                        <option key={id} value={id}>
                          {emp.fullName || emp.name} ({emp.employeeCode || 'Staff'}){' '}
                          {hasAccount ? '— [Already has Login]' : '— [Needs Login]'}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                  />
                </div>
              </div>

              {/* Username & Email in 2 columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. jdoe"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value.toLowerCase().trim() })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="staff@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value.toLowerCase().trim() })
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Access Role *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                >
                  <option value="employee">Employee (Punch Attendance, View Timesheet)</option>
                  <option value="incharge">In-charge (Manage Staff Records & Attendance)</option>
                  <option value="admin">Administrator (Full System & Settings Access)</option>
                </select>
              </div>

              {/* Password with 1-Click Generator & Copy */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const newP = generateRandomPassword();
                      setFormData((p) => ({ ...p, password: newP }));
                    }}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate New</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-3.5 pr-20 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyCredentials(formData.username, formData.password)}
                      title="Copy credentials"
                      className="p-1 text-slate-400 hover:text-blue-600"
                    >
                      {copiedNotification ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Copy credentials and send them to the employee via WhatsApp, Slack, or Email.
                </p>
              </div>

              {/* Footer Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#0b132b] text-white rounded-xl text-sm font-semibold hover:bg-[#1c2541] transition-all shadow-sm disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <RefreshCw className="w-4 h-4 animate-spin" />}
                  <span>Save & Create Login</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESET PASSWORD */}
      {showResetModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Reset Password</h3>
                  <p className="text-xs text-slate-400">Account: {selectedUser.name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowResetModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/60 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              {statusMessage.text && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    statusMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{statusMessage.text}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={resetPasswordVal}
                    onChange={(e) => setResetPasswordVal(e.target.value)}
                    className="w-full pl-3.5 pr-20 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-[#0b132b]/20 focus:border-[#0b132b] text-slate-800"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setResetPasswordVal(generateRandomPassword())}
                      title="Generate random password"
                      className="p-1 text-slate-400 hover:text-slate-600"
                    >
                      <Sparkles className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyCredentials(selectedUser.username, resetPasswordVal)}
                      title="Copy credentials"
                      className="p-1 text-slate-400 hover:text-blue-600"
                    >
                      {copiedNotification ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Click the copy button to copy and share these credentials with the employee.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#0b132b] text-white rounded-xl text-sm font-semibold hover:bg-[#1c2541] transition-all shadow-sm"
                >
                  Save New Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}