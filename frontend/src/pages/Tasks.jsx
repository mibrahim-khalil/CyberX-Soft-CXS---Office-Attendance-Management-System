import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  CheckSquare,
  Plus,
  Search,
  Filter,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  TrendingUp,
  X,
  Tag,
  Flag,
  History,
  Sparkles,
  RefreshCw,
  Send,
  HelpCircle,
  BellRing
} from 'lucide-react';

const resolveStaffName = (emp) => {
  if (!emp) return 'Staff Member';
  if (emp.name && emp.name.toLowerCase() !== 'employee') return emp.name;
  if (emp.fullName) return emp.fullName;
  const composed = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
  if (composed) return composed;
  if (emp.user?.name) return emp.user.name;
  if (emp.userId?.name) return emp.userId.name;
  if (emp.email) return emp.email.split('@')[0];
  if (emp.employeeCode) return emp.employeeCode;
  if (emp.employeeId) return emp.employeeId;
  return 'Staff Member';
};

// Component to properly render multiline bullet points and paragraphs
const FormattedContent = ({ text, clampClass = '', className = '' }) => {
  if (!text) return null;

  // Clamped previews for cards
  if (clampClass) {
    return (
      <p className={`whitespace-pre-line break-words leading-relaxed ${clampClass} ${className}`}>
        {text}
      </p>
    );
  }

  // Full formatted view for drawer & details: auto-format bullets and numbers
  const lines = text.split('\n');
  const hasBullets = lines.some((l) => /^\s*[-*•]\s+/.test(l) || /^\s*\d+\.\s+/.test(l));

  if (!hasBullets) {
    return (
      <p className={`whitespace-pre-line break-words leading-relaxed ${className}`}>
        {text}
      </p>
    );
  }

  return (
    <div className={`space-y-1.5 leading-relaxed ${className}`}>
      {lines.map((line, idx) => {
        const bulletMatch = line.match(/^\s*[-*•]\s+(.*)/);
        const numMatch = line.match(/^\s*(\d+)\.\s+(.*)/);

        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
              <span className="break-words flex-1 text-slate-700">{bulletMatch[1]}</span>
            </div>
          );
        }
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-bold text-blue-600 text-[11px] shrink-0 min-w-[14px]">
                {numMatch[1]}.
              </span>
              <span className="break-words flex-1 text-slate-700">{numMatch[2]}</span>
            </div>
          );
        }
        if (!line.trim()) {
          return <div key={idx} className="h-1.5" />;
        }
        return (
          <p key={idx} className="break-words text-slate-700">
            {line}
          </p>
        );
      })}
    </div>
  );
};

export default function Tasks() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'incharge' || user?.role === 'manager';

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterType, setFilterType] = useState('all'); // all, assigned, self
  const [filterEmployee, setFilterEmployee] = useState('all');

  // Modals & Drawers
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSelfModal, setShowSelfModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [showTimelineDrawer, setShowTimelineDrawer] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  // Form states: Admin assignment
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'High',
    category: 'Development',
    dueDate: ''
  });

  // Form states: Employee Self-initiated work log
  const [selfForm, setSelfForm] = useState({
    title: '',
    category: 'Maintenance & Remaining Work',
    workNote: '',
    progressPercentage: 100,
    workLink: '',
    priority: 'Medium'
  });

  // Form states: Admin Inquiry / Request Update
  const [requestNote, setRequestNote] = useState('');

  // Form states: Employee Work Log
  const [logForm, setLogForm] = useState({
    note: '',
    progressPercentage: 50,
    workLink: '',
    status: 'In Progress'
  });

  useEffect(() => {
    fetchTasks();
    if (isAdmin) {
      fetchEmployees();
    }
  }, [filterStatus, filterPriority, filterEmployee, filterType]);

  const fetchEmployees = async () => {
    try {
      try {
        const res = await api.get('/tasks/assignees');
        const list = res.data?.data || res.data;
        if (Array.isArray(list) && list.length > 0) {
          setEmployees(list);
          return;
        }
      } catch (err) {}

      try {
        const res = await api.get('/employees');
        let list = [];
        if (Array.isArray(res.data)) list = res.data;
        else if (Array.isArray(res.data?.data)) list = res.data.data;
        else if (Array.isArray(res.data?.employees)) list = res.data.employees;

        if (list.length > 0) {
          const formatted = list.map((emp) => ({
            _id: emp._id,
            name: resolveStaffName(emp),
            employeeCode: emp.employeeCode || emp.employeeId || '',
            department: emp.department || '',
            designation: emp.designation || ''
          }));
          setEmployees(formatted);
          return;
        }
      } catch (err) {}

      const uRes = await api.get('/users');
      let uList = Array.isArray(uRes.data) ? uRes.data : uRes.data?.data || [];
      if (uList.length > 0) {
        setEmployees(
          uList.map((u) => ({
            _id: u._id,
            name: resolveStaffName(u),
            employeeCode: u.employeeId || '',
            department: u.department || '',
            designation: u.designation || u.role || 'Staff'
          }))
        );
      }
    } catch (err) {
      console.error('Failed to load assignees:', err);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterPriority !== 'all') params.priority = filterPriority;
      if (filterType !== 'all') params.type = filterType;
      if (filterEmployee !== 'all') params.employeeId = filterEmployee;
      if (search.trim()) params.search = search.trim();

      const res = await api.get('/tasks', { params });
      setTasks(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  // 1. Submit Admin Task
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!createForm.title || !createForm.assignedTo) {
      alert('Please fill in both the Task Title and Assigned Employee');
      return;
    }
    setBtnLoading(true);
    try {
      await api.post('/tasks', createForm);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        assignedTo: '',
        priority: 'High',
        category: 'Development',
        dueDate: ''
      });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create task');
    } finally {
      setBtnLoading(false);
    }
  };

  // 2. Submit Self-Initiated Work Log (Employee Only)
  const handleCreateSelfTask = async (e) => {
    e.preventDefault();
    if (!selfForm.title.trim() || !selfForm.workNote.trim()) {
      alert('Please provide the work title and describe what you accomplished today.');
      return;
    }
    setBtnLoading(true);
    try {
      await api.post('/tasks', {
        ...selfForm,
        isSelfInitiated: true,
        dueDate: new Date().toISOString()
      });
      setShowSelfModal(false);
      setSelfForm({
        title: '',
        category: 'Maintenance & Remaining Work',
        workNote: '',
        progressPercentage: 100,
        workLink: '',
        priority: 'Medium'
      });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit work log');
    } finally {
      setBtnLoading(false);
    }
  };

  // 3. Admin: Open and Send Request Update Modal
  const handleOpenRequestModal = (task) => {
    setSelectedTask(task);
    setRequestNote(
      `Hi ${resolveStaffName(
        task.assignedTo
      )},\n- Please provide your latest progress report.\n- Share if you are facing any blockers.\n- Update deliverable links if available.`
    );
    setShowRequestModal(true);
  };

  const handleSendRequestUpdate = async (e) => {
    e.preventDefault();
    if (!requestNote.trim()) {
      alert('Please enter an update request note.');
      return;
    }
    setBtnLoading(true);
    try {
      await api.post(`/tasks/${selectedTask._id}/request-update`, { note: requestNote });
      setShowRequestModal(false);
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send update request');
    } finally {
      setBtnLoading(false);
    }
  };

  // 4. Employee: Open and Submit Progress Update
  const handleOpenLogModal = (task) => {
    setSelectedTask(task);
    setLogForm({
      note: '',
      progressPercentage: task.progress || 0,
      workLink: '',
      status: task.status === 'Completed' ? 'Completed' : 'In Progress'
    });
    setShowLogModal(true);
  };

  const handleSubmitWorkLog = async (e) => {
    e.preventDefault();
    if (!logForm.note.trim()) {
      alert('Please write what progress was achieved.');
      return;
    }
    setBtnLoading(true);
    try {
      await api.post(`/tasks/${selectedTask._id}/logs`, logForm);
      setShowLogModal(false);
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit work log');
    } finally {
      setBtnLoading(false);
    }
  };

  const handleOpenTimeline = (task) => {
    setSelectedTask(task);
    setShowTimelineDrawer(true);
  };

  const getPriorityBadge = (p) => {
    switch (p) {
      case 'Urgent':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'High':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Low':
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getStatusBadge = (s) => {
    switch (s) {
      case 'Completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'In Review':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'In Progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'To Do':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const totalTasks = tasks.length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const selfReportedCount = tasks.filter((t) => t.isSelfInitiated).length;

  return (
    <div className="space-y-6 pb-12 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Quick Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Work Items</p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">{totalTasks}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <CheckSquare className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active & In Progress</p>
            <p className="text-2xl font-extrabold text-blue-600 mt-1">{inProgressTasks}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Completed Deliveries</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">{completedTasks}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Self-Reported Work</p>
            <p className="text-2xl font-extrabold text-purple-600 mt-1">{selfReportedCount}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 2. Action & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tasks, deliverables, tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchTasks()}
              className="w-full pl-9 pr-3.5 py-2 text-xs font-medium bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
            />
          </div>

          {/* Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Origins</option>
            <option value="assigned">Admin Assigned</option>
            <option value="self">Self-Reported</option>
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="In Review">In Review</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Employee Filter (Admin only) */}
          {isAdmin && (
            <select
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">All Staff</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name} {emp.employeeCode ? `[${emp.employeeCode}]` : ''}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={fetchTasks}
            title="Refresh Tasks"
            className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl border border-slate-200 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons: Strictly Role-Based */}
        <div className="flex items-center gap-2">
          {/* Employee Only: Log Remaining Work */}
          {!isAdmin && (
            <button
              onClick={() => setShowSelfModal(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-xl shadow-xs transition-all"
            >
              <Sparkles className="w-4 h-4 text-purple-600" />
              Log Remaining Work
            </button>
          )}

          {/* Admin Only: Assign Task */}
          {isAdmin && (
            <button
              onClick={() => {
                fetchEmployees();
                setShowCreateModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Assign Task
            </button>
          )}
        </div>
      </div>

      {/* 3. Task Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 bg-white rounded-2xl border border-slate-100">
          <div className="flex flex-col items-center gap-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading Tasks & Logs...</p>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 bg-white rounded-2xl border border-slate-100 text-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <CheckSquare className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Work Items Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            {isAdmin
              ? 'Click "Assign Task" above to delegate projects to your staff.'
              : 'You have no assigned tasks. If you completed remaining or backlog work today, click "Log Remaining Work" above!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map((task) => {
            const assigneeName = resolveStaffName(task.assignedTo);
            const lastLog = task.workLogs?.[0];

            return (
              <div
                key={task._id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                {/* Header */}
                <div className="p-4 sm:p-5 border-b border-slate-50">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getPriorityBadge(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>

                      {task.isSelfInitiated && (
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border bg-purple-50 text-purple-700 border-purple-200 flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" /> Self-Reported
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                        task.status
                      )}`}
                    >
                      {task.status}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800 line-clamp-2 leading-snug">
                    {task.title}
                  </h3>

                  {task.description && (
                    <div className="mt-1.5">
                      <FormattedContent
                        text={task.description}
                        clampClass="line-clamp-2 text-xs text-slate-500"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-3 text-[11px] text-slate-500 font-medium">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    <span>{task.category || 'General'}</span>
                    {task.dueDate && (
                      <>
                        <span className="text-slate-300">•</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Date: {new Date(task.dueDate).toLocaleDateString()}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Pending Admin Request Banner */}
                {task.hasPendingRequest && (
                  <div className="mx-4 mt-3 p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-1">
                      <BellRing className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                      Status Report Requested by Admin
                    </div>
                    <FormattedContent
                      text={task.lastAdminRequestNote || 'Please update current task status and report any blockers.'}
                      clampClass="line-clamp-2 italic text-[11px] text-amber-700"
                    />
                  </div>
                )}

                {/* Progress Bar & Assigned Info */}
                <div className="p-4 sm:p-5 space-y-4 flex-1">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-600">Completion</span>
                      <span className="text-blue-600">{task.progress || 0}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          task.progress === 100
                            ? 'bg-emerald-500'
                            : task.progress > 50
                            ? 'bg-blue-600'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${task.progress || 0}%` }}
                      />
                    </div>
                  </div>

                  {/* Assignee Card */}
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/70 border border-slate-100">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                        {assigneeName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{assigneeName}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {task.assignedTo?.designation || task.assignedTo?.department || 'Staff'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Last Log Snippet */}
                  {lastLog && (
                    <div
                      className={`p-2.5 rounded-xl text-[11px] border ${
                        lastLog.entryType === 'admin_request'
                          ? 'bg-amber-50/40 border-amber-200 text-amber-900'
                          : 'bg-blue-50/40 border-blue-100/60 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between font-medium mb-1">
                        <span className="font-bold flex items-center gap-1 text-[11px]">
                          {lastLog.entryType === 'admin_request' ? (
                            <>
                              <HelpCircle className="w-3 h-3 text-amber-600" />
                              Admin Inquiry
                            </>
                          ) : (
                            <>
                              <MessageSquare className="w-3 h-3 text-blue-600" />
                              Activity Log
                            </>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(lastLog.loggedAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      <FormattedContent
                        text={lastLog.note}
                        clampClass="line-clamp-2 italic"
                        className="text-[11px]"
                      />
                      {lastLog.workLink && (
                        <a
                          href={lastLog.workLink.startsWith('http') ? lastLog.workLink : `https://${lastLog.workLink}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:underline mt-1"
                        >
                          <ExternalLink className="w-2.5 h-2.5" /> Deliverable Link
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="px-4 py-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleOpenTimeline(task)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
                  >
                    <History className="w-3.5 h-3.5 text-slate-400" />
                    Timeline ({task.workLogs?.length || 0})
                  </button>

                  {/* Admin Action: Request Update / Ask Report */}
                  {isAdmin ? (
                    <button
                      onClick={() => handleOpenRequestModal(task)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
                    >
                      <Send className="w-3 h-3" />
                      Request Update
                    </button>
                  ) : (
                    /* Employee Action: Log Progress */
                    <button
                      onClick={() => handleOpenLogModal(task)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                        task.hasPendingRequest
                          ? 'text-white bg-amber-600 hover:bg-amber-700 animate-pulse'
                          : 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {task.hasPendingRequest ? 'Respond to Admin' : 'Update'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. MODAL: Admin Request Status Update / Ask Report */}
      {/* ========================================================= */}
      {showRequestModal && selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Request Status & Report Update</h3>
                  <p className="text-xs text-slate-400">
                    Ask {resolveStaffName(selectedTask.assignedTo)} for progress on this task
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRequestModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendRequestUpdate} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Update Request Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Ask for current progress, deliverable status, or blockers..."
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 resize-none font-mono text-xs leading-relaxed"
                />
              </div>

              {/* Quick Prompt Buttons */}
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Quick Prompts:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Please submit today's milestone report.",
                    'Are you blocked on anything?',
                    'What percentage is complete so far?',
                    'Please provide the deliverable link/PR.'
                  ].map((prompt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setRequestNote(prompt)}
                      className="text-[11px] font-medium px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 rounded-lg transition-colors border border-slate-200"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={btnLoading}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {btnLoading ? 'Sending...' : 'Send Request to Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODAL: Employee Log Remaining Work */}
      {/* ========================================================= */}
      {showSelfModal && !isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Log Remaining Work / Daily Activity</h3>
                  <p className="text-xs text-slate-400">
                    Record independent accomplishments when not assigned a project
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSelfModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSelfTask} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  What did you work on? <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bug fixes on auth module, Client revisions, Documentation"
                  value={selfForm.title}
                  onChange={(e) => setSelfForm({ ...selfForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Category
                  </label>
                  <input
                    type="text"
                    value={selfForm.category}
                    onChange={(e) => setSelfForm({ ...selfForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Priority
                  </label>
                  <select
                    value={selfForm.priority}
                    onChange={(e) => setSelfForm({ ...selfForm, priority: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800"
                  >
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Detailed Notes / Accomplishments <span className="text-rose-500">*</span>
                  <span className="text-[10px] text-slate-400 font-normal ml-2">
                    (Use - or 1. for bullet lists)
                  </span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder={`- Fixed navbar responsiveness\n- Resolved MongoDB connection timeouts\n- Updated documentation and API tests`}
                  value={selfForm.workNote}
                  onChange={(e) => setSelfForm({ ...selfForm, workNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800 resize-none font-mono text-xs leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Work Progress / Completion (%)
                  </label>
                  <span className="text-xs font-extrabold text-purple-600">
                    {selfForm.progressPercentage}%
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={selfForm.progressPercentage}
                  onChange={(e) =>
                    setSelfForm({ ...selfForm, progressPercentage: Number(e.target.value) })
                  }
                  className="w-full accent-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Deliverable Link / PR / File URL (Optional)
                </label>
                <input
                  type="text"
                  placeholder="https://github.com/... or Figma link"
                  value={selfForm.workLink}
                  onChange={(e) => setSelfForm({ ...selfForm, workLink: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSelfModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={btnLoading}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {btnLoading ? 'Saving...' : 'Post to Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. MODAL: Admin Assign Task */}
      {/* ========================================================= */}
      {showCreateModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Assign New Task</h3>
                  <p className="text-xs text-slate-400">Delegate work and set expectations</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Task Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement User Authentication Module"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Assign To Employee <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={createForm.assignedTo}
                    onChange={(e) => setCreateForm({ ...createForm, assignedTo: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
                  >
                    <option value="">
                      {employees.length === 0
                        ? 'Loading staff...'
                        : `Select Employee (${employees.length} available)`}
                    </option>
                    {employees.map((emp) => {
                      const staffName = resolveStaffName(emp);
                      return (
                        <option key={emp._id} value={emp._id}>
                          {staffName} {emp.employeeCode ? `[${emp.employeeCode}]` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Priority
                  </label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Category / Tag
                  </label>
                  <input
                    type="text"
                    placeholder="Development, Design, Marketing..."
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={createForm.dueDate}
                    onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Description & Instructions
                  <span className="text-[10px] text-slate-400 font-normal ml-2">
                    (Use - or 1. for bullet lists)
                  </span>
                </label>
                <textarea
                  rows={4}
                  placeholder={`- Deliver initial dashboard wireframes\n- Integrate user profile API\n- Provide test coverage report`}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 resize-none font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={btnLoading}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {btnLoading ? 'Assigning...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. MODAL: Employee Progress Log Update */}
      {/* ========================================================= */}
      {showLogModal && selectedTask && !isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Submit Progress Update</h3>
                  <p className="text-xs text-slate-400 line-clamp-1">{selectedTask.title}</p>
                </div>
              </div>
              <button
                onClick={() => setShowLogModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedTask.hasPendingRequest && (
              <div className="p-3 my-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                <span className="font-bold flex items-center gap-1 mb-1">
                  <BellRing className="w-3.5 h-3.5 text-amber-600" />
                  Admin Inquiry:
                </span>
                <FormattedContent
                  text={selectedTask.lastAdminRequestNote}
                  className="italic text-amber-800"
                />
              </div>
            )}

            <form onSubmit={handleSubmitWorkLog} className="space-y-4 mt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  What did you achieve today? <span className="text-rose-500">*</span>
                  <span className="text-[10px] text-slate-400 font-normal ml-2">
                    (Use - or 1. for bullet points)
                  </span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder={`- Fixed backend API crash\n- Added validation for form submission\n- Updated client documentation`}
                  value={logForm.note}
                  onChange={(e) => setLogForm({ ...logForm, note: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 resize-none font-mono text-xs leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Overall Task Progress (%)
                  </label>
                  <span className="text-xs font-extrabold text-blue-600">{logForm.progressPercentage}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={logForm.progressPercentage}
                  onChange={(e) =>
                    setLogForm({ ...logForm, progressPercentage: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Deliverable URL / Proof Link (Optional)
                </label>
                <input
                  type="text"
                  placeholder="https://github.com/... or Figma link"
                  value={logForm.workLink}
                  onChange={(e) => setLogForm({ ...logForm, workLink: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={btnLoading}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all disabled:opacity-50"
                >
                  {btnLoading ? 'Saving...' : 'Submit Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 8. DRAWER: Task History & Progress Timeline */}
      {/* ========================================================= */}
      {showTimelineDrawer && selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getStatusBadge(
                      selectedTask.status
                    )}`}
                  >
                    {selectedTask.status}
                  </span>
                  {selectedTask.isSelfInitiated && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border bg-purple-50 text-purple-700 border-purple-200 flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" /> Self-Reported
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-800 mt-2">{selectedTask.title}</h3>
              </div>
              <button
                onClick={() => setShowTimelineDrawer(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-6">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <p className="font-bold text-slate-700 mb-2">Work Description & Deliverables</p>
                <FormattedContent
                  text={selectedTask.description || 'No detailed instructions provided.'}
                  className="text-slate-600 text-xs"
                />
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-blue-600" />
                  Work Logs & Updates ({selectedTask.workLogs?.length || 0})
                </h4>

                {!selectedTask.workLogs || selectedTask.workLogs.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400">
                    No progress logs yet.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {selectedTask.workLogs.map((log, idx) => (
                      <div key={log._id || idx} className="relative">
                        <div
                          className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-white shadow-xs ${
                            log.entryType === 'admin_request' ? 'bg-amber-500' : 'bg-blue-600'
                          }`}
                        />
                        <div
                          className={`p-3.5 rounded-xl border shadow-xs space-y-2 ${
                            log.entryType === 'admin_request'
                              ? 'bg-amber-50/50 border-amber-200'
                              : 'bg-white border-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800 flex items-center gap-1">
                              {log.userName}
                              {log.entryType === 'admin_request' && (
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                                  Admin Request
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(log.loggedAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>

                          {/* Bullet and multi-line formatted note */}
                          <FormattedContent text={log.note} className="text-xs text-slate-600" />

                          {log.entryType !== 'admin_request' && (
                            <div className="flex items-center justify-between pt-2 border-t border-slate-50 text-[11px] font-semibold">
                              <span className="text-blue-600">Progress: {log.progressPercentage}%</span>
                              {log.workLink && (
                                <a
                                  href={log.workLink.startsWith('http') ? log.workLink : `https://${log.workLink}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                                >
                                  <ExternalLink className="w-3 h-3" /> Deliverable
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50">
              {isAdmin ? (
                <button
                  onClick={() => {
                    setShowTimelineDrawer(false);
                    handleOpenRequestModal(selectedTask);
                  }}
                  className="w-full py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Request Status Update
                </button>
              ) : (
                <button
                  onClick={() => {
                    setShowTimelineDrawer(false);
                    handleOpenLogModal(selectedTask);
                  }}
                  className="w-full py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all"
                >
                  Log Progress Update
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}