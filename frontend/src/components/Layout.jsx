import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  FileBarChart,
  Eye,
  UserCog,
  Settings as SettingsIcon,
  LogOut,
  ChevronDown,
  Clock,
  Calendar,
  Menu,
  X,
  ClipboardList,
  ShieldCheck
} from 'lucide-react';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userRole = String(user?.role || '').toLowerCase();

  const getHeaderInfo = () => {
    const path = location.pathname;
    switch (path) {
      case '/':
        return { title: 'Dashboard', subtitle: "Live attendance metrics and today's shift overview" };
      case '/employees':
        return { title: 'Staff Directory', subtitle: 'Manage office workforce and employee records' };
      case '/attendance':
        return { title: 'Daily Attendance', subtitle: 'Real-time check-in, check-out, and shift logs' };
      case '/reports':
        return { title: 'Attendance Reports', subtitle: 'Generate, filter, and export staff attendance data' };
      case '/monitoring':
        return { title: 'Live Monitoring', subtitle: 'Real-time office presence and break tracking' };
      case '/tasks':
        return {
          title: userRole === 'admin' ? 'Work & Task Management' : 'My Work & Tasks',
          subtitle: userRole === 'admin'
            ? 'Assign tasks, monitor project milestones, and inspect daily staff logs'
            : 'Track your assigned work, log daily progress, and submit deliverables'
        };
      case '/admin/work-tracking':
        return {
          title: 'Work Oversight Journal',
          subtitle: 'Confidential staff performance evaluations, work audits, and review records'
        };
      case '/users':
        return { title: 'User Management', subtitle: 'Configure system logins and account access roles' };
      case '/settings':
        return { title: 'System Settings', subtitle: 'Account preferences, security, and office network rules' };
      case '/portal':
        return { title: 'Staff Attendance Terminal', subtitle: 'Live clock-in, break tracking, and monthly summary' };
      case '/my-calendar':
        return { title: 'My Attendance Calendar', subtitle: 'Browse past attendance history and monthly breakdown' };
      default:
        return { title: 'Office Attendance', subtitle: 'MediaBuzz Global Management Console' };
    }
  };

  const headerInfo = getHeaderInfo();

  const adminSections = [
    {
      section: 'OVERVIEW',
      items: [{ label: 'Dashboard', path: '/', icon: LayoutDashboard }]
    },
    {
      section: 'OPERATIONS',
      items: [
        { label: 'Daily Attendance', path: '/attendance', icon: CalendarCheck },
        { label: 'Work & Tasks', path: '/tasks', icon: ClipboardList },
        { label: 'Work Oversight', path: '/admin/work-tracking', icon: ShieldCheck },
        { label: 'Live Monitoring', path: '/monitoring', icon: Eye }
      ]
    },
    {
      section: 'WORKFORCE',
      items: [{ label: 'Staff Directory', path: '/employees', icon: Users }]
    },
    {
      section: 'ANALYTICS',
      items: [{ label: 'Reports & Export', path: '/reports', icon: FileBarChart }]
    },
    {
      section: 'SYSTEM',
      items: [
        { label: 'User Logins', path: '/users', icon: UserCog },
        { label: 'Settings', path: '/settings', icon: SettingsIcon }
      ]
    }
  ];

  const inchargeSections = [
    {
      section: 'OPERATIONS',
      items: [
        { label: 'Work & Tasks', path: '/tasks', icon: ClipboardList },
        { label: 'Work Oversight', path: '/admin/work-tracking', icon: ShieldCheck },
        { label: 'Live Monitoring', path: '/monitoring', icon: Eye }
      ]
    },
    {
      section: 'ANALYTICS',
      items: [{ label: 'Reports & Export', path: '/reports', icon: FileBarChart }]
    },
    {
      section: 'SYSTEM',
      items: [{ label: 'Settings', path: '/settings', icon: SettingsIcon }]
    }
  ];

  const employeeSections = [
    {
      section: 'MY WORKSPACE',
      items: [
        { label: 'Punch Machine', path: '/portal', icon: Clock },
        { label: 'My Tasks', path: '/tasks', icon: ClipboardList },
        { label: 'My Calendar', path: '/my-calendar', icon: Calendar }
      ]
    },
    {
      section: 'SYSTEM',
      items: [{ label: 'Account Settings', path: '/settings', icon: SettingsIcon }]
    }
  ];

  let navSections = employeeSections;
  if (userRole === 'admin') navSections = adminSections;
  else if (userRole === 'incharge' || userRole === 'manager') navSections = inchargeSections;

  const NavLinksContent = () => (
    <div className="space-y-5">
      {navSections.map((group) => (
        <div key={group.section} className="space-y-1">
          <div className="px-3 text-[10px] font-extrabold text-slate-400/80 uppercase tracking-widest mb-1.5">
            {group.section}
          </div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-white/10 text-white border border-white/10 shadow-sm'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* ================= DESKTOP SIDEBAR ================= */}
      <aside className="hidden lg:flex w-64 bg-[#081a30] text-white flex-col justify-between p-4 border-r border-slate-800 shrink-0 select-none">
        <div className="overflow-y-auto custom-scrollbar pr-1">
          {/* Logo Header */}
          <div className="flex items-center gap-3 px-1 py-3 mb-6 border-b border-slate-800/80">
            <img
              src="/logo.png"
              alt="MediaBuzz Global"
              className="h-10 w-auto object-contain rounded-lg"
              onError={(e) => {
                // Graceful fallback if image is loading
                e.target.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-tight text-white leading-tight truncate">MediaBuzz</p>
              <p className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase mt-0.5">
                {userRole === 'admin' ? 'ADMIN CONSOLE' : 'STAFF PORTAL'}
              </p>
            </div>
          </div>

          <NavLinksContent />
        </div>

        <div className="pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 border border-sky-400/30 flex items-center justify-center font-bold text-xs shrink-0">
                {(user?.fullName || user?.name || user?.username || 'US').substring(0, 2).toUpperCase()}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">{user?.fullName || user?.name || user?.username || 'User'}</p>
                <p className="text-[10px] text-slate-400 capitalize">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MOBILE SLIDE-OUT DRAWER ================= */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          ></div>

          <div className="relative w-72 max-w-[80vw] bg-[#081a30] text-white flex flex-col justify-between p-5 z-10 shadow-2xl">
            <div className="overflow-y-auto custom-scrollbar pr-1">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <img src="/logo.png" alt="MediaBuzz Global" className="h-8 w-auto object-contain rounded-md" />
                  <div>
                    <p className="text-sm font-bold text-white leading-none">MediaBuzz</p>
                    <p className="text-[10px] text-slate-400 uppercase mt-0.5">Portal</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <NavLinksContent />
            </div>

            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={handleLogout}
                className="w-full py-2.5 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              title="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="truncate">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
                {headerInfo.title}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 hidden sm:block truncate">
                {headerInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition"
            >
              <div className="w-7 h-7 rounded-full bg-[#0d2a4a] text-white flex items-center justify-center text-xs font-bold">
                {(user?.fullName || user?.name || user?.username || 'US').substring(0, 2).toUpperCase()}
              </div>
              <div className="hidden sm:block text-left text-xs pr-1">
                <p className="font-bold text-slate-800 leading-none">{user?.fullName || user?.name || user?.username || 'User'}</p>
                <p className="text-[10px] text-slate-400 capitalize mt-0.5">{user?.role}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            {profileOpen && (
              <div
                className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-1.5 z-50 animate-in fade-in"
                onMouseLeave={() => setProfileOpen(false)}
              >
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-800 truncate">{user?.fullName || user?.name || 'User'}</p>
                  <p className="text-[10px] text-slate-400 truncate">@{user?.username}</p>
                </div>
                <NavLink
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <SettingsIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>Account Settings</span>
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition text-left"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full">
          {children}
        </main>
      </div>
    </div>
  );
}