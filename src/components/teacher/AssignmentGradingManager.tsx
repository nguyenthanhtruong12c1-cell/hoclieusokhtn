import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Eye,
  FileCheck2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Assignment, GRADES, Grade, SUBJECT_META, Submission, UserAccount } from '../../types';
import { getAssignmentGrade, getStudentGrade } from '../../utils/grade';
import { formatDateTimeVi, formatDateVi, isDueDateOverdue } from '../../utils/media';
import { ConfirmModal } from '../common/ConfirmModal';
import { SubmissionPreview } from '../shared/SubmissionPreview';

interface AssignmentGradingManagerProps {
  triggerAddSignal?: number;
}

export function AssignmentGradingManager({ triggerAddSignal }: AssignmentGradingManagerProps) {
  const { data, addAssignment, updateAssignment, deleteAssignment, gradeSubmission } = useApp();
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    () => data.assignments[0]?.id || ''
  );

  // Assignment Form Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [title, setTitle] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [grade, setGrade] = useState<Grade>(8);
  const [requirements, setRequirements] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [formError, setFormError] = useState('');

  // Grading Drawer / Modal
  const [gradingTarget, setGradingTarget] = useState<{
    submission: Submission;
    student: UserAccount;
  } | null>(null);
  const [gradeInput, setGradeInput] = useState('');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [gradeError, setGradeError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);

  const students = useMemo(
    () => data.users.filter((u) => u.role === 'student'),
    [data.users]
  );

  useEffect(() => {
    if (!data.assignments.some((a) => a.id === selectedAssignmentId)) {
      setSelectedAssignmentId(data.assignments[0]?.id || '');
    }
  }, [data.assignments, selectedAssignmentId]);

  useEffect(() => {
    if (triggerAddSignal && triggerAddSignal > 0) {
      openCreateAssignment();
    }
  }, [triggerAddSignal]);

  const selectedAssignment = useMemo(
    () => data.assignments.find((a) => a.id === selectedAssignmentId) || null,
    [data.assignments, selectedAssignmentId]
  );

  const openCreateAssignment = () => {
    setEditingAssignment(null);
    setTitle('');
    const defaultLesson = data.lessons[0];
    setLessonId(defaultLesson?.id || '');
    setGrade(defaultLesson?.grade || 8);
    setRequirements('');
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setDueDate(nextWeek);
    setFormError('');
    setFormOpen(true);
  };

  const openEditAssignment = (asg: Assignment) => {
    setEditingAssignment(asg);
    setTitle(asg.title);
    setLessonId(asg.lessonId);
    setGrade(getAssignmentGrade(asg, data.lessons) || 8);
    setRequirements(asg.requirements);
    setDueDate(asg.dueDate);
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim() || !requirements.trim() || !dueDate) {
      setFormError('Vui lòng nhập tiêu đề, yêu cầu và hạn nộp.');
      return;
    }
    const linkedLesson = lessonId ? data.lessons.find((l) => l.id === lessonId) : null;
    const effectiveGrade: Grade = linkedLesson ? linkedLesson.grade : grade;

    if (editingAssignment) {
      updateAssignment(editingAssignment.id, {
        title: title.trim(),
        lessonId,
        grade: effectiveGrade,
        requirements: requirements.trim(),
        dueDate,
      });
    } else {
      const created = addAssignment({
        title: title.trim(),
        lessonId,
        grade: effectiveGrade,
        requirements: requirements.trim(),
        dueDate,
      });
      setSelectedAssignmentId(created.id);
    }
    setFormOpen(false);
  };

  const openGradingModal = (submission: Submission, student: UserAccount) => {
    setGradingTarget({ submission, student });
    setGradeInput(submission.grade !== null ? String(submission.grade) : '');
    setFeedbackInput(submission.teacherFeedback || '');
    setGradeError('');
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingTarget) return;
    setGradeError('');
    const parsed = Number(gradeInput.replace(',', '.'));
    if (gradeInput.trim() === '' || Number.isNaN(parsed) || parsed < 0 || parsed > 10) {
      setGradeError('Điểm số phải là số hợp lệ trong thang điểm từ 0 đến 10.');
      return;
    }
    gradeSubmission(gradingTarget.submission.id, parsed, feedbackInput);
    setGradingTarget(null);
  };

  const selectedAssignmentGrade = useMemo(
    () => (selectedAssignment ? getAssignmentGrade(selectedAssignment, data.lessons) : null),
    [selectedAssignment, data.lessons]
  );

  const studentRows = useMemo(() => {
    if (!selectedAssignment) return [];
    return students
      .filter((student) => {
        if (!selectedAssignmentGrade) return true;
        const stGrade = getStudentGrade(student);
        if (stGrade === selectedAssignmentGrade) return true;
        // Keep students who already submitted even if their class changed later
        return data.submissions.some(
          (s) => s.assignmentId === selectedAssignment.id && s.studentId === student.id
        );
      })
      .map((student) => {
        const submission =
          data.submissions.find(
            (s) => s.assignmentId === selectedAssignment.id && s.studentId === student.id
          ) || null;
        return { student, submission };
      });
  }, [selectedAssignment, selectedAssignmentGrade, students, data.submissions]);

  const submittedCount = studentRows.filter((r) => r.submission !== null).length;
  const gradedCount = studentRows.filter((r) => r.submission && r.submission.grade !== null).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Assignment List */}
        <section className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Danh sách bài tập</h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-600">
              {data.assignments.length}
            </span>
          </div>

          {data.assignments.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                <ClipboardList className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">Chưa có bài tập nào</p>
              <button
                type="button"
                onClick={openCreateAssignment}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs shadow-sky-600/20 transition-colors hover:bg-sky-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Giao bài tập đầu tiên</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.assignments.map((asg) => {
                const linkedLesson = data.lessons.find((l) => l.id === asg.lessonId);
                const asgGrade = getAssignmentGrade(asg, data.lessons);
                const eligibleStudentsCount = asgGrade
                  ? students.filter((st) => getStudentGrade(st) === asgGrade).length
                  : students.length;
                const subsForAsg = data.submissions.filter((s) => s.assignmentId === asg.id);
                const pendingCount = subsForAsg.filter((s) => s.grade === null).length;
                const active = asg.id === selectedAssignmentId;

                return (
                  <button
                    key={asg.id}
                    type="button"
                    onClick={() => setSelectedAssignmentId(asg.id)}
                    className={`w-full rounded-2xl border p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all ${
                      active
                        ? 'border-sky-500/80 bg-sky-50/40 ring-1 ring-inset ring-sky-500/20'
                        : 'border-slate-200/90 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="truncate font-semibold text-sky-700">
                        {linkedLesson
                          ? `${SUBJECT_META[linkedLesson.subject].shortLabel} · Lớp ${linkedLesson.grade}`
                          : asgGrade
                            ? `Bài tập chung · Khối ${asgGrade}`
                            : 'Bài tập chung'}
                      </span>
                      <span className="shrink-0 font-mono tabular-nums">
                        Hạn {formatDateVi(asg.dueDate)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900">
                      {asg.title}
                    </h3>
                    <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono tabular-nums">
                        Đã nộp: {subsForAsg.length}/{eligibleStudentsCount}
                      </span>
                      {pendingCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-700">
                            {pendingCount} bài chờ chấm
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Selected Assignment & Student Tracking Table */}
        <section className="space-y-5 lg:col-span-8">
          {!selectedAssignment ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-14 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ClipboardList className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900">
                Chọn một bài tập để theo dõi và chấm điểm
              </p>
            </div>
          ) : (
            <>
              {/* Assignment Detail Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-sky-700">
                      {data.lessons.find((l) => l.id === selectedAssignment.lessonId)?.title ||
                        'Bài tập chung'}
                    </p>
                    <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
                      {selectedAssignment.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditAssignment(selectedAssignment)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(selectedAssignment)}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      aria-label="Xóa bài tập"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {selectedAssignment.requirements}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      isDueDateOverdue(selectedAssignment.dueDate)
                        ? 'text-red-700'
                        : 'text-slate-700'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Hạn nộp: <span className="font-mono">{formatDateVi(selectedAssignment.dueDate)}</span>
                    {isDueDateOverdue(selectedAssignment.dueDate) && ' (Đã hết hạn)'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileCheck2 className="h-3.5 w-3.5 text-sky-600" />
                    Đã nộp:{' '}
                    <strong className="font-mono tabular-nums text-slate-900">
                      {submittedCount}/{studentRows.length}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Đã chấm:{' '}
                    <strong className="font-mono tabular-nums text-emerald-700">
                      {gradedCount}/{submittedCount}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Tracking & Grading Table */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="border-b border-slate-200/80 px-5 py-3.5">
                  <h3 className="text-sm font-bold text-slate-900">
                    Bảng theo dõi nộp bài &amp; Chấm điểm
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3">Học sinh</th>
                        <th className="px-4 py-3">Trạng thái</th>
                        <th className="px-4 py-3">Thời gian nộp</th>
                        <th className="px-4 py-3 text-right">Điểm (10)</th>
                        <th className="px-5 py-3 text-right">Xem &amp; Chấm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-10 text-center text-xs text-slate-500">
                            Chưa có tài khoản học sinh nào trong hệ thống.
                          </td>
                        </tr>
                      ) : (
                        studentRows.map(({ student, submission }) => (
                        <tr key={student.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-slate-900">{student.fullName}</div>
                            <div className="font-mono text-xs text-slate-500">
                              Lớp {student.className} · @{student.username}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            {!submission ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                <Clock className="h-3.5 w-3.5" />
                                Chưa nộp
                              </span>
                            ) : submission.grade !== null ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Đã chấm điểm
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                <FileCheck2 className="h-3.5 w-3.5" />
                                Đã nộp · Chờ chấm
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600">
                            {submission ? formatDateTimeVi(submission.submittedAt) : '—'}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-sm font-bold tabular-nums">
                            {submission && submission.grade !== null ? (
                              <span className="text-emerald-700">{submission.grade.toFixed(1)}</span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {submission ? (
                              <button
                                type="button"
                                onClick={() => openGradingModal(submission, student)}
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                                  submission.grade === null
                                    ? 'bg-sky-600 text-white hover:bg-sky-700'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>
                                  {submission.grade === null ? 'Xem & Chấm bài' : 'Xem / Sửa điểm'}
                                </span>
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">Chưa có tệp</span>
                            )}
                          </td>
                        </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Create / Edit Assignment Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingAssignment ? 'Chỉnh sửa bài tập' : 'Giao bài tập mới'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Bài học liên kết
                </label>
                <select
                  value={lessonId}
                  onChange={(e) => {
                    const nextLessonId = e.target.value;
                    setLessonId(nextLessonId);
                    const matched = data.lessons.find((l) => l.id === nextLessonId);
                    if (matched) setGrade(matched.grade);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="">Bài tập chung (không gắn bài học)</option>
                  {data.lessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      [{SUBJECT_META[lesson.subject].shortLabel} · Lớp {lesson.grade}] {lesson.title}
                    </option>
                  ))}
                </select>
              </div>

              {!lessonId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Khối lớp áp dụng *
                  </label>
                  <div className="mt-1.5 grid grid-cols-4 gap-2">
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrade(g)}
                        className={`rounded-xl border px-3 py-2 font-mono text-xs font-semibold transition-colors ${
                          grade === g
                            ? 'border-sky-600 bg-sky-50 text-sky-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Khối {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Tiêu đề bài tập *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Vẽ sơ đồ tư duy bài Phản ứng hóa học"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Yêu cầu thực hành / sản phẩm nộp *
                </label>
                <textarea
                  rows={4}
                  required
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Mô tả chi tiết yêu cầu vẽ sơ đồ, quay video thí nghiệm tại nhà hoặc nộp báo cáo..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Hạn nộp bài *</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  {editingAssignment ? 'Lưu bài tập' : 'Giao bài tập'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview & Grading Modal */}
      {gradingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Chấm bài làm của {gradingTarget.student.fullName} (Lớp{' '}
                  {gradingTarget.student.className})
                </h3>
                <p className="text-xs text-slate-500">
                  Nộp lúc {formatDateTimeVi(gradingTarget.submission.submittedAt)} ·{' '}
                  {selectedAssignment?.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng khung chấm bài"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
              {/* Left: Live File Preview + Student Note */}
              <div className="space-y-4 lg:col-span-7">
                <SubmissionPreview
                  fileName={gradingTarget.submission.fileName}
                  fileType={gradingTarget.submission.fileType}
                  fileSize={gradingTarget.submission.fileSize}
                  fileDataUrl={gradingTarget.submission.fileDataUrl}
                />

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-700">Ghi chú của học sinh:</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {gradingTarget.submission.studentNote || 'Học sinh không để lại ghi chú.'}
                  </p>
                </div>
              </div>

              {/* Right: Grading Form */}
              <form
                onSubmit={handleSaveGrade}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5"
              >
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-slate-900">Đánh giá &amp; Nhận xét</h4>

                  {gradeError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {gradeError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="teacher-grade-input"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Điểm số (Thang điểm 10) *
                    </label>
                    <input
                      id="teacher-grade-input"
                      type="number"
                      min={0}
                      max={10}
                      step={0.25}
                      required
                      value={gradeInput}
                      onChange={(e) => setGradeInput(e.target.value)}
                      placeholder="Ví dụ: 9.5"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-lg font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[7, 8, 8.5, 9, 9.5, 10].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setGradeInput(String(val))}
                          className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
                            gradeInput === String(val)
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="teacher-feedback-input"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Lời phê &amp; Góp ý của giáo viên
                    </label>
                    <textarea
                      id="teacher-feedback-input"
                      rows={5}
                      value={feedbackInput}
                      onChange={(e) => setFeedbackInput(e.target.value)}
                      placeholder="Nhận xét về độ chính xác kiến thức, cách trình bày sơ đồ hoặc thao tác thí nghiệm của học sinh..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setGradingTarget(null)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <Save className="h-4 w-4" />
                    <span>Lưu điểm &amp; Lời phê</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa bài tập này?"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa bài tập "${deleteTarget.title}" cùng toàn bộ bài nộp của học sinh trong bài tập này?`
            : ''
        }
        confirmLabel="Xóa bài tập"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteAssignment(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
