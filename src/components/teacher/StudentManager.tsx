import {
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  ListPlus,
  Lock,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { computeNextStudentCredentials, useApp } from '../../context/AppContext';
import { AccountStatus, UserAccount } from '../../types';
import { ConfirmModal } from '../common/ConfirmModal';

type AddMode = 'single' | 'paste' | 'file';

interface ParsedRow {
  fullName: string;
  className: string;
}

interface StudentManagerProps {
  triggerAddSignal?: number;
}

export function StudentManager({ triggerAddSignal }: StudentManagerProps) {
  const {
    data,
    addStudent,
    addStudentsBulk,
    updateStudent,
    deleteStudent,
    clearAllStudents,
    showToast,
  } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [revealedPwdIds, setRevealedPwdIds] = useState<Record<string, boolean>>({});

  // Add Students Modal (3 modes: single, paste, Excel/CSV)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>('single');
  const [singleName, setSingleName] = useState('');
  const [singleClass, setSingleClass] = useState('8A');
  const [pasteClass, setPasteClass] = useState('8A');
  const [pasteText, setPasteText] = useState('');
  const [fileDefaultClass, setFileDefaultClass] = useState('8A');
  const [fileRows, setFileRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [addError, setAddError] = useState('');

  // Edit Existing Student Modal
  const [editingStudent, setEditingStudent] = useState<UserAccount | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    className: '',
    username: '',
    password: '',
    status: 'active' as AccountStatus,
  });
  const [editError, setEditError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);

  const students = useMemo(
    () => data.users.filter((u) => u.role === 'student'),
    [data.users]
  );

  React.useEffect(() => {
    if (triggerAddSignal && triggerAddSignal > 0) {
      openAddModal('single');
    }
  }, [triggerAddSignal]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter]);

  const activeCount = students.filter((s) => s.status === 'active').length;
  const lockedCount = students.length - activeCount;

  const openAddModal = (mode: AddMode = 'single') => {
    setAddMode(mode);
    setSingleName('');
    setPasteText('');
    setFileRows([]);
    setFileName('');
    setAddError('');
    setAddModalOpen(true);
  };

  // Live preview of next auto-generated credential for Single mode
  const singlePreview = useMemo(() => {
    const existingSet = new Set(data.users.map((u) => u.username.toLowerCase()));
    return computeNextStudentCredentials(singleClass || '8A', existingSet, 1);
  }, [data.users, singleClass]);

  // Parse pasted lines (supports "Nguyễn Văn A" or "Nguyễn Văn A, 8A" or "Nguyễn Văn A\t8A" or "1. Nguyễn Văn A")
  const parsedPasteRows = useMemo<ParsedRow[]>(() => {
    const fallbackClass = pasteClass.trim() || '8A';
    return pasteText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        // Strip leading numbering like "1. " or "01) "
        const cleanLine = line.replace(/^\d+[\.\)\-\s]+/, '').trim();
        const parts = cleanLine.split(/[\t,;]/).map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          return { fullName: parts[0], className: parts[1] };
        }
        return { fullName: cleanLine, className: fallbackClass };
      })
      .filter((r) => r.fullName.length > 0);
  }, [pasteText, pasteClass]);

  // Preview auto-generated accounts for Paste or File mode
  const bulkPreviewList = useMemo(() => {
    const sourceRows = addMode === 'paste' ? parsedPasteRows : fileRows;
    const existingSet = new Set(data.users.map((u) => u.username.toLowerCase()));
    return sourceRows.map((row) => {
      const creds = computeNextStudentCredentials(row.className, existingSet, 1);
      existingSet.add(creds.username);
      return {
        ...row,
        username: creds.username,
        password: creds.password,
      };
    });
  }, [addMode, parsedPasteRows, fileRows, data.users]);

  const handleUploadSpreadsheet = async (file: File | undefined) => {
    if (!file) return;
    setAddError('');
    setFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1 });

      const defaultCls = fileDefaultClass.trim() || '8A';
      const extracted: ParsedRow[] = [];

      // Check if row 0 is a header row
      let nameColIdx = -1;
      let classColIdx = -1;
      let startRow = 0;

      if (rows.length > 0 && Array.isArray(rows[0])) {
        const headerCells = rows[0].map((c) => String(c ?? '').trim().toLowerCase());
        const foundName = headerCells.findIndex(
          (h) => h.includes('họ tên') || h.includes('ho ten') || h.includes('tên') || h === 'name'
        );
        const foundClass = headerCells.findIndex(
          (h) => h.includes('lớp') || h.includes('lop') || h === 'class'
        );
        if (foundName !== -1 || foundClass !== -1) {
          nameColIdx = foundName !== -1 ? foundName : 0;
          classColIdx = foundClass;
          startRow = 1;
        }
      }

      for (let i = startRow; i < rows.length; i += 1) {
        const row = rows[i];
        if (!Array.isArray(row)) continue;
        const cells = row.map((c) => String(c ?? '').trim());
        if (cells.every((c) => !c)) continue;

        let fullName = '';
        let className = defaultCls;

        if (nameColIdx !== -1) {
          fullName = cells[nameColIdx] || '';
          if (classColIdx !== -1 && cells[classColIdx]) {
            className = cells[classColIdx];
          }
        } else {
          // Auto-detect: skip column 0 if it's purely numeric STT (1, 2, 3...)
          const col0 = cells[0] || '';
          if (/^\d+$/.test(col0) && cells[1]) {
            fullName = cells[1];
            if (cells[2]) className = cells[2];
          } else {
            fullName = col0;
            if (cells[1]) className = cells[1];
          }
        }

        if (fullName && !/^(stt|họ và tên|họ tên)$/i.test(fullName)) {
          extracted.push({ fullName, className });
        }
      }

      if (extracted.length === 0) {
        setAddError('Không tìm thấy tên học sinh hợp lệ trong tệp.');
        setFileRows([]);
        return;
      }

      setFileRows(extracted);
    } catch {
      setAddError('Không thể đọc tệp Excel/CSV. Vui lòng kiểm tra lại định dạng tệp.');
      setFileRows([]);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleSheet = XLSX.utils.aoa_to_sheet([
      ['STT', 'Họ và tên', 'Lớp'],
      [1, 'Nguyễn Minh An', '8A'],
      [2, 'Trần Gia Bảo', '8A'],
      [3, 'Lê Khánh Chi', '8A'],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sampleSheet, 'DanhSachHocSinh');
    XLSX.writeFile(wb, 'mau_danh_sach_hoc_sinh_SSCI.xlsx');
  };

  const handleExportAccounts = () => {
    if (students.length === 0) {
      showToast('Chưa có học sinh nào để xuất danh sách.', 'info');
      return;
    }
    const sheetData = [
      ['STT', 'Họ và tên', 'Lớp', 'Tên đăng nhập', 'Mật khẩu', 'Trạng thái'],
      ...students.map((s, idx) => [
        idx + 1,
        s.fullName,
        s.className,
        s.username,
        s.password,
        s.status === 'active' ? 'Hoạt động' : 'Tạm khóa',
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TaiKhoanHocSinh');
    XLSX.writeFile(wb, 'danh_sach_tai_khoan_SSCI.xlsx');
    showToast('Đã xuất tệp Excel danh sách tài khoản học sinh.', 'success');
  };

  const handleConfirmAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    if (addMode === 'single') {
      const res = addStudent({
        fullName: singleName,
        className: singleClass,
      });
      if (!res.ok) {
        setAddError(res.error || 'Vui lòng nhập đầy đủ họ tên và lớp.');
        return;
      }
      setAddModalOpen(false);
      return;
    }

    const rowsToCreate = addMode === 'paste' ? parsedPasteRows : fileRows;
    const res = addStudentsBulk(rowsToCreate);
    if (!res.ok) {
      setAddError(res.error || 'Danh sách trống.');
      return;
    }
    setAddModalOpen(false);
  };

  const openEditModal = (student: UserAccount) => {
    setEditingStudent(student);
    setEditForm({
      fullName: student.fullName,
      className: student.className,
      username: student.username,
      password: student.password,
      status: student.status,
    });
    setEditError('');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setEditError('');
    const res = updateStudent(editingStudent.id, editForm);
    if (!res.ok) {
      setEditError(res.error || 'Không thể cập nhật.');
      return;
    }
    setEditingStudent(null);
  };

  return (
    <div className="space-y-6">
      {/* Compact Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Tổng học sinh</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-900">
            {students.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Hoạt động</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
            {activeCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Tạm khóa</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Lock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-amber-700">
            {lockedCount}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
        <div className="relative min-w-[200px] max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm họ tên, lớp, tài khoản..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl bg-slate-100/90 p-1 ring-1 ring-inset ring-slate-200/60">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'active', label: 'Hoạt động' },
                { id: 'locked', label: 'Tạm khóa' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/70'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => openAddModal('file')}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-200/80 bg-sky-50/90 px-3.5 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Nhập danh sách</span>
          </button>

          {students.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportAccounts}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xuất Excel</span>
              </button>

              <button
                type="button"
                onClick={() => setDeleteAllOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Xóa toàn bộ</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Students Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <p className="mt-4 text-base font-bold text-slate-900">
              {students.length === 0 ? 'Chưa có học sinh nào' : 'Không tìm thấy học sinh'}
            </p>
            {students.length === 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openAddModal('single')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-xs shadow-sky-600/20 transition-colors hover:bg-sky-700"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Gõ tên học sinh</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('paste')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <ListPlus className="h-4 w-4" />
                  <span>Dán danh sách</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddModal('file')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Tải Excel / CSV</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">STT</th>
                  <th className="px-4 py-3.5">Họ và tên</th>
                  <th className="px-4 py-3.5">Lớp</th>
                  <th className="px-4 py-3.5">Tên đăng nhập</th>
                  <th className="px-4 py-3.5">Mật khẩu</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student, idx) => {
                  const revealed = Boolean(revealedPwdIds[student.id]);
                  return (
                    <tr key={student.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-500">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {student.fullName}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                        {student.className}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-medium text-sky-800">
                        {student.username}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-2 font-mono text-xs text-slate-600">
                          <span>{revealed ? student.password : '••••••••'}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedPwdIds((prev) => ({
                                ...prev,
                                [student.id]: !prev[student.id],
                              }))
                            }
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            aria-label={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          >
                            {revealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {student.status === 'active' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Hoạt động</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <Lock className="h-3.5 w-3.5" />
                            <span>Tạm khóa</span>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Student(s) Modal - 3 Modes */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmAdd}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">Thêm tài khoản học sinh</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 3 Input Method Tabs */}
            <div className="grid grid-cols-3 gap-1.5 border-b border-slate-100 bg-slate-50 px-6 py-2.5">
              {(
                [
                  { id: 'single', label: 'Gõ trực tiếp', icon: UserPlus },
                  { id: 'paste', label: 'Dán nhiều dòng', icon: ListPlus },
                  { id: 'file', label: 'Tải Excel / CSV', icon: FileSpreadsheet },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = addMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setAddMode(tab.id);
                      setAddError('');
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-white text-sky-800 shadow-xs ring-1 ring-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {addError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {addError}
                </div>
              )}

              {/* MODE 1: SINGLE */}
              {addMode === 'single' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Họ và tên học sinh *
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={singleName}
                        onChange={(e) => setSingleName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Minh An"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Lớp *</label>
                      <input
                        type="text"
                        required
                        value={singleClass}
                        onChange={(e) => setSingleClass(e.target.value)}
                        placeholder="8A"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-3">
                    <span className="text-xs font-medium text-sky-900">Tài khoản tự động tạo:</span>
                    <div className="flex items-center gap-3 font-mono text-xs font-semibold text-sky-800">
                      <span>TK: {singlePreview.username}</span>
                      <span aria-hidden="true">·</span>
                      <span>MK: {singlePreview.password}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* MODE 2: PASTE MULTI-LINE */}
              {addMode === 'paste' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <label className="whitespace-nowrap text-xs font-semibold text-slate-700">
                      Lớp mặc định:
                    </label>
                    <input
                      type="text"
                      value={pasteClass}
                      onChange={(e) => setPasteClass(e.target.value)}
                      placeholder="8A"
                      className="w-28 rounded-xl border border-slate-300 px-3 py-1.5 text-sm focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <textarea
                    rows={6}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Mỗi dòng 1 học sinh (hoặc Họ tên, Lớp):\nNguyễn Minh An\nTrần Gia Bảo\nLê Khánh Chi, 8B`}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              )}

              {/* MODE 3: EXCEL / CSV */}
              {addMode === 'file' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <label className="whitespace-nowrap text-xs font-semibold text-slate-700">
                        Lớp mặc định (nếu tệp không có cột Lớp):
                      </label>
                      <input
                        type="text"
                        value={fileDefaultClass}
                        onChange={(e) => setFileDefaultClass(e.target.value)}
                        className="w-24 rounded-xl border border-slate-300 px-3 py-1.5 text-sm focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Tải tệp mẫu Excel</span>
                    </button>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-7 text-center transition-colors hover:border-sky-400 hover:bg-sky-50/40">
                    <Upload className="h-8 w-8 text-sky-600" />
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {fileName ? `Đã chọn: ${fileName}` : 'Chọn tệp Excel (.xlsx, .xls) hoặc CSV'}
                    </p>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      className="hidden"
                      onChange={(e) => handleUploadSpreadsheet(e.target.files?.[0])}
                    />
                  </label>
                </div>
              )}

              {/* Auto-generated Preview Table for Paste & File modes */}
              {addMode !== 'single' && bulkPreviewList.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700">
                    Xem trước {bulkPreviewList.length} tài khoản tự động tạo (hs + lớp + stt)
                  </div>
                  <div className="max-h-52 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-white text-slate-500">
                        <tr className="border-b border-slate-100">
                          <th className="px-3.5 py-2">Họ và tên</th>
                          <th className="px-3 py-2">Lớp</th>
                          <th className="px-3 py-2">Tên đăng nhập</th>
                          <th className="px-3.5 py-2">Mật khẩu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bulkPreviewList.map((item, i) => (
                          <tr key={`${item.username}-${i}`}>
                            <td className="px-3.5 py-2 font-medium text-slate-900">
                              {item.fullName}
                            </td>
                            <td className="px-3 py-2 font-mono text-slate-600">{item.className}</td>
                            <td className="px-3 py-2 font-mono font-semibold text-sky-700">
                              {item.username}
                            </td>
                            <td className="px-3.5 py-2 font-mono text-slate-600">
                              {item.password}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700"
              >
                {addMode === 'single'
                  ? 'Tạo tài khoản'
                  : `Tạo ${bulkPreviewList.length} tài khoản`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">Sửa thông tin học sinh</h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              {editError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Lớp *</label>
                  <input
                    type="text"
                    required
                    value={editForm.className}
                    onChange={(e) => setEditForm({ ...editForm, className: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Tên đăng nhập *
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Mật khẩu *</label>
                  <input
                    type="text"
                    required
                    value={editForm.password}
                    onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, status: 'active' })}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    editForm.status === 'active'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Hoạt động</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditForm({ ...editForm, status: 'locked' })}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                    editForm.status === 'locked'
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Lock className="h-4 w-4" />
                  <span>Tạm khóa</span>
                </button>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa tài khoản học sinh?"
        description={
          deleteTarget
            ? `Xóa tài khoản ${deleteTarget.fullName} (${deleteTarget.username}) cùng bài nộp và tiến độ học của học sinh này?`
            : ''
        }
        confirmLabel="Xóa tài khoản"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteStudent(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />

      <ConfirmModal
        open={deleteAllOpen}
        title={`Xóa toàn bộ ${students.length} học sinh?`}
        description="Tất cả tài khoản học sinh, bài nộp và tiến độ học của học sinh sẽ bị xóa. Bài học và bài tập vẫn được giữ nguyên."
        confirmLabel="Xóa toàn bộ"
        onCancel={() => setDeleteAllOpen(false)}
        onConfirm={() => {
          clearAllStudents();
          setDeleteAllOpen(false);
        }}
      />
    </div>
  );
}
