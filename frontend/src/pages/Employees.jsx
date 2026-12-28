import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  Edit2, 
  Trash2, 
  Mail, 
  Phone, 
  Building2, 
  X, 
  AlertCircle, 
  ShieldCheck, 
  UserCheck,
  Hash
} from 'lucide-react';
import api from '../api/axios.js';

// Central Employee ID Formatter for MediaBuzz Global
export const formatEmployeeId = (emp, fallbackIndex) => {
  if (!emp && fallbackIndex === undefined) return 'MBG-001';
  
  let raw = typeof emp === 'object' && emp !== null
    ? (emp.employeeCode || emp.employeeId || emp.code || emp._id || emp.id)
    : emp;

  if (raw === undefined || raw === null || String(raw).trim() === '') {
    if (fallbackIndex !== undefined) {
      return `MBG-${String(fallbackIndex + 1).padStart(3, '0')}`;
    }
    return 'MBG-001';
  }

  const str = String(raw).trim();

  // If already formatted with standard prefixes
  if (/^(MBG|CXS|EMP)-/i.test(str)) {
    return str.replace(/^(CXS|EMP)-/i, 'MBG-').toUpperCase();
  }

  // If pure numeric (e.g. 1, 2, 14) -> MBG-001, MBG-002, MBG-014
  if (/^\d+$/.test(str)) {
    return `MBG-${str.padStart(3, '0')}`;
  }

  // If 24-character hexadecimal MongoDB ObjectId
  if (/^[0-9a-fA-F]{24}$/.test(str)) {
    return `MBG-${str.slice(-4).toUpperCase()}`;
  }

  return `MBG-${str.toUpperCase()}`;
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(null);

  // Delete Confirmation Modal
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    fullName: '',
    employeeCode: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    joiningDate: new Date().toISOString().split('T')[0],
    status: 'Active'
  });

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/employees');
      if (res.data && res.data.success) {
        setEmployees(res.data.data || []);
      } else if (Array.isArray(res.data)) {
        setEmployees(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch employees:', err);
      setError(err.response?.data?.message || 'Failed to load employee directory.');
    } finally {
      setLoading(false);
    }
  };

  // Department list for filter dropdown
  const departments = useMemo(() => {
    const set = new Set();
    employees.forEach(emp => {
      if (emp.department) set.add(emp.department);
    });
    return ['All', ...Array.from(set)];
  }, [employees]);

  // Filtered employee list
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp, idx) => {
      const empName = (emp.fullName || emp.name || '').toLowerCase();
      const email = (emp.email || '').toLowerCase();
      const formattedCode = formatEmployeeId(emp, idx).toLowerCase();
      const rawId = (emp.employeeId || emp._id || '').toLowerCase();
      const dept = (emp.department || '').toLowerCase();
      const term = searchTerm.toLowerCase();

      const matchesSearch = 
        empName.includes(term) || 
        email.includes(term) || 
        formattedCode.includes(term) || 
        rawId.includes(term) ||
        dept.includes(term);

      const matchesDept = selectedDept === 'All' || emp.department === selectedDept;
      const empStatus = emp.status || (emp.isActive !== false ? 'Active' : 'Inactive');
      const matchesStatus = selectedStatus === 'All' || empStatus === selectedStatus;

      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [employees, searchTerm, selectedDept, selectedStatus]);

  // KPI Metrics calculation
  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(e => (e.status || (e.isActive !== false ? 'Active' : 'Inactive')) === 'Active').length;
  const departmentCount = departments.length > 1 ? departments.length - 1 : 0;
  const newJoineesThisMonth = employees.filter(e => {
    const jDate = e.joiningDate || e.joinDate || e.createdAt;
    if (!jDate) return false;
    const joinDate = new Date(jDate);
    const now = new Date();
    return joinDate.getMonth() === now.getMonth() && joinDate.getFullYear() === now.getFullYear();
  }).length;

  const handleOpenModal = (employee = null) => {
    setModalError(null);
    if (employee) {
      setEditingEmployee(employee);
      const empName = employee.fullName || employee.name || '';
      setFormData({
        fullName: empName,
        employeeCode: employee.employeeCode || formatEmployeeId(employee),
        email: employee.email || '',
        phone: employee.phone || employee.phoneNumber || '',
        department: employee.department || '',
        designation: employee.designation || '',
        joiningDate: (employee.joiningDate || employee.joinDate)
          ? new Date(employee.joiningDate || employee.joinDate).toISOString().split('T')[0] 
          : new Date().toISOString().split('T')[0],
        status: employee.status || (employee.isActive !== false ? 'Active' : 'Inactive')
      });
    } else {
      setEditingEmployee(null);
      const nextCode = `MBG-${String(employees.length + 1).padStart(3, '0')}`;
      setFormData({
        fullName: '',
        employeeCode: nextCode,
        email: '',
        phone: '',
        department: '',
        designation: '',
        joiningDate: new Date().toISOString().split('T')[0],
        status: 'Active'
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingEmployee(null);
    setModalError(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError(null);

    const formattedCode = formatEmployeeId(formData.employeeCode.trim() || formData.fullName);

    const payload = {
      fullName: formData.fullName.trim(),
      name: formData.fullName.trim(),
      employeeCode: formattedCode,
      employeeId: formattedCode,
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      phoneNumber: formData.phone.trim(),
      department: formData.department.trim(),
      designation: formData.designation.trim(),
      joiningDate: formData.joiningDate,
      joinDate: formData.joiningDate,
      status: formData.status,
      isActive: formData.status === 'Active'
    };

    try {
      if (editingEmployee) {
        await api.put(`/employees/${editingEmployee._id}`, payload);
      } else {
        await api.post('/employees', payload);
      }
      fetchEmployees();
      handleCloseModal();
    } catch (err) {
      setModalError(err.response?.data?.message || err.response?.data?.error || 'Failed to save employee profile.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    try {
      await api.delete(`/employees/${deleteConfirmId}`);
      fetchEmployees();
      setDeleteConfirmId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete employee.');
    } finally {
      setIsDeleting(false);
    }
  };

  const getAvatarInfo = (name = '') => {
    const cleanName = name.trim();
    if (!cleanName) return { initials: 'MB', colorClass: 'bg-slate-100 text-slate-700' };
    const parts = cleanName.split(' ');
    const initials = parts.length > 1 
      ? (parts[0][0] + parts[1][0]).toUpperCase() 
      : cleanName.slice(0, 2).toUpperCase();

    const colorPalettes = [
      'bg-blue-50 text-blue-700 border-blue-200/60',
      'bg-emerald-50 text-emerald-700 border-emerald-200/60',
      'bg-violet-50 text-violet-700 border-violet-200/60',
      'bg-amber-50 text-amber-700 border-amber-200/60',
      'bg-rose-50 text-rose-700 border-rose-200/60'
    ];
    const index = cleanName.charCodeAt(0) % colorPalettes.length;
    return { initials, colorClass: colorPalettes[index] };
  };

  return (
    <div className="w-full space-y-8 pb-12 font-sans antialiased text-slate-800">

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Staff */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Total Staff
            </span>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-[#081a30]">
              {loading ? '—' : totalEmployees}
            </span>
            <span className="text-xs font-semibold text-slate-400">members</span>
          </div>
        </div>

        {/* Active Members */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Active Members
            </span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-emerald-700">
              {loading ? '—' : activeEmployees}
            </span>
            <span className="text-xs font-semibold text-emerald-600">on roster</span>
          </div>
        </div>

        {/* Departments */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Departments
            </span>
            <div className="w-10 h-10 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-600">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-[#081a30]">
              {loading ? '—' : departmentCount}
            </span>
            <span className="text-xs font-semibold text-slate-400">active teams</span>
          </div>
        </div>

        {/* New Joinees This Month */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Joined This Month
            </span>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-[#081a30]">
              {loading ? '—' : newJoineesThisMonth}
            </span>
            <span className="text-xs font-semibold text-slate-400">new additions</span>
          </div>
        </div>

      </div>

      {/* Main Staff Directory Card */}
      <div className="bg-white rounded-3xl border border-slate-100 p-6 sm:p-8 shadow-sm space-y-6">
        
        {/* Controls Bar: Search, Filters & Action Button */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Left: Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, ID (e.g. MBG-001)..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-slate-800 text-sm font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all"
            />
          </div>

          {/* Right: Department Filter, Status Filter & Add Button */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Department Dropdown */}
            <div className="relative">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="appearance-none px-4 py-3 pr-10 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all cursor-pointer shadow-xs"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept === 'All' ? 'All Departments' : dept}
                  </option>
                ))}
              </select>
              <Filter className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>

            {/* Status Dropdown */}
            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="appearance-none px-4 py-3 pr-10 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all cursor-pointer shadow-xs"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <ShieldCheck className="absolute right-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            </div>

            {/* Add Employee Button (SIRA Navy) */}
            <button
              onClick={() => handleOpenModal()}
              className="inline-flex items-center space-x-2 px-5 py-3 bg-[#0c2443] hover:bg-[#081a30] text-white text-xs font-bold rounded-xl transition-all shadow-sm active:scale-95"
            >
              <UserPlus className="w-4 h-4 text-emerald-400" />
              <span>Add Employee</span>
            </button>

          </div>

        </div>

        {/* Directory Data Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="py-4 px-5">Employee</th>
                <th className="py-4 px-5">Department</th>
                <th className="py-4 px-5">Designation</th>
                <th className="py-4 px-5">Contact</th>
                <th className="py-4 px-5">Joining Date</th>
                <th className="py-4 px-5">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-2 border-slate-300 border-t-[#0c2443] mb-2" />
                    <p className="text-xs">Loading employee records...</p>
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                    <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No employees found</p>
                    <p className="text-xs text-slate-400 mt-1">Try adjusting your search criteria or add a new member.</p>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp, idx) => {
                  const empName = emp.fullName || emp.name || 'Staff Member';
                  const empCode = formatEmployeeId(emp, idx);
                  const { initials, colorClass } = getAvatarInfo(empName);
                  const isActive = (emp.status || (emp.isActive !== false ? 'Active' : 'Inactive')) === 'Active';

                  return (
                    <tr key={emp._id || idx} className="hover:bg-slate-50/60 transition-colors">
                      {/* Name & ID */}
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-3.5">
                          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center font-bold text-xs flex-shrink-0 ${colorClass}`}>
                            {initials}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 tracking-tight">
                              {empName}
                            </div>
                            <div className="text-xs text-[#0c2443] font-mono font-semibold">
                              {empCode}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Department */}
                      <td className="py-4 px-5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/60">
                          {emp.department || 'General'}
                        </span>
                      </td>

                      {/* Designation */}
                      <td className="py-4 px-5 text-xs text-slate-600 font-semibold">
                        {emp.designation || 'Staff Member'}
                      </td>

                      {/* Contact Info */}
                      <td className="py-4 px-5">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center space-x-1.5 text-slate-600">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span className="truncate max-w-[160px]">{emp.email || '—'}</span>
                          </div>
                          {(emp.phone || emp.phoneNumber) && (
                            <div className="flex items-center space-x-1.5 text-slate-400 text-[11px]">
                              <Phone className="w-3 h-3" />
                              <span>{emp.phone || emp.phoneNumber}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Joining Date */}
                      <td className="py-4 px-5 text-xs text-slate-500">
                        {(emp.joiningDate || emp.joinDate)
                          ? new Date(emp.joiningDate || emp.joinDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })
                          : '—'}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5">
                        {isActive ? (
                          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            <span>Inactive</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            onClick={() => handleOpenModal(emp)}
                            title="Edit Employee"
                            className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all shadow-xs"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(emp._id)}
                            title="Delete Employee"
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all shadow-xs"
                          >
                            <Trash2 className="w-4 h-4" />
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

        {/* Footer Summary */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2 font-medium">
          <div>
            Showing <span className="font-bold text-slate-700">{filteredEmployees.length}</span> of{' '}
            <span className="font-bold text-slate-700">{totalEmployees}</span> employee profiles
          </div>
          <div className="flex items-center space-x-1">
            <span>MediaBuzz Global (PVT) LTD — Employee Directory</span>
          </div>
        </div>

      </div>

      {/* Add / Edit Employee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 sm:p-8 space-y-6 animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                  {editingEmployee ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#081a30]">
                    {editingEmployee ? 'Edit Employee Profile' : 'Add New Employee'}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    {editingEmployee ? 'Update staff member information and status.' : 'Register a new team member with an official MBG ID.'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseModal}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200/80 rounded-2xl text-rose-800 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="e.g. Sarah Jenkins"
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  />
                </div>

                {/* Employee Code / ID */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Employee Code / ID *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="employeeCode"
                      value={formData.employeeCode}
                      onChange={handleInputChange}
                      placeholder="e.g. MBG-001"
                      required
                      className="w-full pl-9 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                    />
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="sarah@mediabuzz.com"
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  />
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+92 300 1234567"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  />
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Department *
                  </label>
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    onChange={handleInputChange}
                    placeholder="e.g. Engineering, Design, Media"
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  />
                </div>

                {/* Designation */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Designation *
                  </label>
                  <input
                    type="text"
                    name="designation"
                    value={formData.designation}
                    onChange={handleInputChange}
                    placeholder="e.g. Senior Frontend Dev"
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  />
                </div>

                {/* Joining Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    name="joiningDate"
                    value={formData.joiningDate}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  />
                </div>

                {/* Status Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Status
                  </label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0c2443]/10 focus:border-[#0c2443] transition-all shadow-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="inline-flex items-center space-x-2 px-6 py-3 bg-[#0c2443] hover:bg-[#081a30] text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50 active:scale-95"
                >
                  {modalLoading ? (
                    <span>Saving...</span>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4 text-emerald-400" />
                      <span>{editingEmployee ? 'Update Profile' : 'Save Employee'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900">Delete Employee?</h4>
              <p className="text-xs text-slate-500 font-medium">
                Are you sure you want to remove this employee? This action will permanently remove their profile.
              </p>
            </div>
            <div className="pt-2 flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="w-1/2 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteEmployee}
                disabled={isDeleting}
                className="w-1/2 py-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}