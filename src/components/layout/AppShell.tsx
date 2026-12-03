import { KeyRound, LogOut, Menu, Microscope, X } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface AppShellProps {
  navItems: NavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  breadcrumb: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  navItems,
  activeNavId,
  onSelectNav,
  breadcrumb,
  headerAction,
  children,
}: AppShellProps) {
  const { currentUser, logout, changeOwnPassword } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Change password modal (especially for students)
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState('');

  if (!currentUser) return null;

  const isTeacher = currentUser.role === 'teacher';

  const handleOpenPwdModal = () => {
    setCurPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setPwdError('');
    setPwdModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleSubmitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (!curPwd || !newPwd || !confirmPwd) {
      setPwdError('Vui lòng nhập đầy đủ các ô mật khẩu.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }
    const res = changeOwnPassword(curPwd, newPwd);
    if (!res.ok) {
      setPwdError(res.error || 'Không thể đổi mật khẩu.');
      return;
    }
    setPwdModalOpen(false);
  };

  const userInitial = (currentUser.fullName.trim().split(/\s+/).pop() || currentUser.username)
    .charAt(0)
    .toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white shadow-sm shadow-sky-600/20">
              <Microscope className="h-5 w-5" />
            </div>
            <span className="whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-slate-900">
              SSCI
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 lg:hidden"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Info Card */}
        <div className="px-3 pt-3.5 pb-1">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/75 bg-slate-50/75 px-3 py-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold text-white shadow-2xs ${
                isTeacher
                  ? 'bg-gradient-to-br from-sky-600 to-sky-700'
                  : 'bg-gradient-to-br from-emerald-600 to-teal-600'
              }`}
              aria-hidden="true"
            >
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {currentUser.fullName}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {isTeacher ? 'Giáo viên' : `Lớp ${currentUser.className}`} ·{' '}
                <span className="font-mono">{currentUser.username}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 p-3" aria-label="Điều hướng chính">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? isTeacher
                      ? 'bg-sky-50/90 font-semibold text-sky-900 shadow-2xs ring-1 ring-inset ring-sky-200/70'
                      : 'bg-emerald-50/90 font-semibold text-emerald-900 shadow-2xs ring-1 ring-inset ring-emerald-200/70'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      active
                        ? isTeacher
                          ? 'text-sky-600'
                          : 'text-emerald-600'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? isTeacher
                          ? 'bg-sky-100/90 text-sky-800'
                          : 'bg-emerald-100/90 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls */}
      <div className="space-y-1 border-t border-slate-200/80 p-3">
        <button
          type="button"
          onClick={handleOpenPwdModal}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <KeyRound className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="whitespace-nowrap">Đổi mật khẩu</span>
        </button>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200/80 bg-white shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {breadcrumb}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-3">{headerAction}</div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Change Password Modal */}
      {pwdModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Đổi mật khẩu</h3>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPassword} className="mt-4 space-y-3.5">
              {pwdError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {pwdError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  value={curPwd}
                  onChange={(e) => setCurPwd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Mật khẩu mới</label>
                <input
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwdModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  Lưu mật khẩu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
