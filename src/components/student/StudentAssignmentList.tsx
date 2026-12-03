import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  MessageSquareQuote,
  Send,
  UploadCloud,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SUBJECT_META, SubmissionFileType } from '../../types';
import {
  filterAssignmentsForGrade,
  getAssignmentGrade,
  getStudentGrade,
} from '../../utils/grade';
import {
  detectFileCategory,
  formatDateTimeVi,
  formatDateVi,
  formatFileSize,
  isDueDateOverdue,
  readFileAsDataUrl,
} from '../../utils/media';
import { SubmissionPreview } from '../shared/SubmissionPreview';

interface StudentAssignmentListProps {
  initialAssignmentId?: string | null;
}

interface PendingUploadFile {
  fileName: string;
  fileType: SubmissionFileType;
  fileSize: number;
  fileDataUrl: string;
  isSessionOnly: boolean;
}

export function StudentAssignmentList({ initialAssignmentId }: StudentAssignmentListProps) {
  const { data, currentUser, submitAssignment, showToast } = useApp();

  const studentGrade = useMemo(() => getStudentGrade(currentUser), [currentUser]);
  const gradeAssignments = useMemo(
    () => filterAssignmentsForGrade(data.assignments, data.lessons, studentGrade),
    [data.assignments, data.lessons, studentGrade]
  );

  const [selectedId, setSelectedId] = useState<string>(
    () => initialAssignmentId || gradeAssignments[0]?.id || ''
  );
  const [dragActive, setDragActive] = useState(false);
  const [pendingFile, setPendingFile] = useState<PendingUploadFile | null>(null);
  const [note, setNote] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isReuploading, setIsReuploading] = useState(false);

  useEffect(() => {
    if (initialAssignmentId && gradeAssignments.some((a) => a.id === initialAssignmentId)) {
      setSelectedId(initialAssignmentId);
    }
  }, [initialAssignmentId, gradeAssignments]);

  useEffect(() => {
    if (!gradeAssignments.some((a) => a.id === selectedId)) {
      setSelectedId(gradeAssignments[0]?.id || '');
    }
  }, [gradeAssignments, selectedId]);

  const selectedAssignment = useMemo(
    () => gradeAssignments.find((a) => a.id === selectedId) || null,
    [gradeAssignments, selectedId]
  );

  const mySubmission = useMemo(() => {
    if (!selectedAssignment || !currentUser) return null;
    return (
      data.submissions.find(
        (s) => s.assignmentId === selectedAssignment.id && s.studentId === currentUser.id
      ) || null
    );
  }, [selectedAssignment, currentUser, data.submissions]);

  // Reset upload draft when switching assignment
  useEffect(() => {
    setPendingFile(null);
    setNote(mySubmission?.studentNote || '');
    setUploadError('');
    setIsReuploading(false);
  }, [selectedId, mySubmission?.id]);

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    const allowedExt = /\.(jpg|jpeg|png|gif|webp|mp4|webm|ogg|mov|pdf|doc|docx)$/i;
    if (!allowedExt.test(file.name) && !file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setUploadError(
        'Định dạng tệp chưa được hỗ trợ. Vui lòng chọn ảnh (JPG, PNG), video (MP4, WebM), PDF hoặc Word (.doc, .docx).'
      );
      return;
    }

    try {
      const { dataUrl, isSessionOnly } = await readFileAsDataUrl(file);
      const fileType = detectFileCategory(file.name, file.type);
      setPendingFile({
        fileName: file.name,
        fileType,
        fileSize: file.size,
        fileDataUrl: dataUrl,
        isSessionOnly,
      });
      if (isSessionOnly) {
        showToast(
          'Tệp có dung lượng lớn (>2.5MB) sẽ hiển thị trực tiếp trong phiên làm việc hiện tại.',
          'info'
        );
      }
    } catch {
      setUploadError('Không thể đọc tệp vừa chọn. Vui lòng thử lại.');
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFileChosen(file);
  };

  const handleSubmitWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    setUploadError('');

    if (!pendingFile) {
      setUploadError('Vui lòng chọn hoặc kéo thả tệp bài làm từ thiết bị trước khi nộp.');
      return;
    }

    submitAssignment(selectedAssignment.id, {
      fileName: pendingFile.fileName,
      fileType: pendingFile.fileType,
      fileSize: pendingFile.fileSize,
      fileDataUrl: pendingFile.fileDataUrl,
      studentNote: note.trim(),
    });
    setPendingFile(null);
    setIsReuploading(false);
  };

  const showUploadForm = !mySubmission || isReuploading;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Assignment List */}
      <section className="space-y-3 lg:col-span-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {studentGrade ? `Bài tập Khối ${studentGrade}` : 'Bài tập được giao'}
          </h2>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-600">
            {gradeAssignments.length}
          </span>
        </div>

        {gradeAssignments.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center text-xs text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {studentGrade
              ? `Hiện chưa có bài tập nào cho Khối ${studentGrade}.`
              : 'Hiện chưa có bài tập nào được giáo viên giao.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {gradeAssignments.map((asg) => {
              const lesson = data.lessons.find((l) => l.id === asg.lessonId);
              const asgGrade = getAssignmentGrade(asg, data.lessons);
              const sub = currentUser
                ? data.submissions.find(
                    (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
                  )
                : null;
              const overdue = isDueDateOverdue(asg.dueDate) && !sub;
              const active = asg.id === selectedId;

              return (
                <button
                  key={asg.id}
                  type="button"
                  onClick={() => setSelectedId(asg.id)}
                  className={`w-full rounded-2xl border p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all ${
                    active
                      ? 'border-emerald-500/80 bg-emerald-50/40 ring-1 ring-inset ring-emerald-500/20'
                      : 'border-slate-200/90 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="truncate font-semibold text-sky-700">
                      {lesson
                        ? `${SUBJECT_META[lesson.subject].shortLabel} · Lớp ${lesson.grade}`
                        : asgGrade
                          ? `Bài tập chung · Khối ${asgGrade}`
                          : 'Bài tập'}
                    </span>
                    <span className="shrink-0 font-mono tabular-nums">
                      Hạn {formatDateVi(asg.dueDate)}
                    </span>
                  </div>

                  <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900">
                    {asg.title}
                  </h3>

                  <div className="mt-2.5 text-xs">
                    {!sub ? (
                      overdue ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Chưa nộp · Đã quá hạn
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          Chưa nộp bài
                        </span>
                      )
                    ) : sub.grade !== null ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã chấm: <span className="font-mono">{sub.grade.toFixed(1)}/10</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-sky-700">
                        <FileCheck2 className="h-3.5 w-3.5" />
                        Đã nộp · Chờ giáo viên chấm
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Right: Assignment Detail, Upload Work, Grade & Feedback */}
      <section className="space-y-5 lg:col-span-8">
        {!selectedAssignment ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-14 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ClipboardList className="h-6 w-6" />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">
              {gradeAssignments.length === 0
                ? studentGrade
                  ? `Chưa có bài tập nào cho Khối ${studentGrade}`
                  : 'Chưa có bài tập nào'
                : 'Chọn một bài tập bên trái để xem yêu cầu và nộp bài làm'}
            </p>
          </div>
        ) : (
          <>
            {/* Requirement Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="text-xs font-medium text-sky-700">
                Thuộc bài học:{' '}
                {data.lessons.find((l) => l.id === selectedAssignment.lessonId)?.title ||
                  'Khoa học Tự nhiên'}
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {selectedAssignment.title}
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    isDueDateOverdue(selectedAssignment.dueDate) && !mySubmission
                      ? 'text-red-700'
                      : 'text-slate-700'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Hạn nộp:{' '}
                  <span className="font-mono">{formatDateVi(selectedAssignment.dueDate)}</span>
                  {isDueDateOverdue(selectedAssignment.dueDate) && !mySubmission && ' (Quá hạn)'}
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-700">Yêu cầu của giáo viên:</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {selectedAssignment.requirements}
                </p>
              </div>
            </div>

            {/* Grade & Teacher Feedback Banner (if graded) */}
            {mySubmission && mySubmission.grade !== null && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 font-mono text-lg font-bold tabular-nums text-white">
                      {mySubmission.grade.toFixed(1)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-emerald-950">
                        Kết quả chấm điểm: {mySubmission.grade.toFixed(1)} / 10 điểm
                      </p>
                      <p className="text-xs text-emerald-800">
                        Đã chấm lúc{' '}
                        {mySubmission.gradedAt ? formatDateTimeVi(mySubmission.gradedAt) : '—'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <MessageSquareQuote className="h-4 w-4" />
                    <span>Lời nhận xét của giáo viên:</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {mySubmission.teacherFeedback || 'Giáo viên chưa để lại lời phê bổ sung.'}
                  </p>
                </div>
              </div>
            )}

            {/* Existing Submission View */}
            {mySubmission && !isReuploading && (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Bài làm bạn đã nộp</h3>
                    <p className="text-xs text-slate-500">
                      Thời gian nộp: {formatDateTimeVi(mySubmission.submittedAt)}
                    </p>
                  </div>
                  {mySubmission.grade === null && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsReuploading(true);
                        setNote(mySubmission.studentNote);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Nộp lại tệp khác
                    </button>
                  )}
                </div>

                <SubmissionPreview
                  fileName={mySubmission.fileName}
                  fileType={mySubmission.fileType}
                  fileSize={mySubmission.fileSize}
                  fileDataUrl={mySubmission.fileDataUrl}
                />

                {mySubmission.studentNote && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-700">Ghi chú kèm bài làm:</p>
                    <p className="mt-1 text-sm text-slate-700">{mySubmission.studentNote}</p>
                  </div>
                )}
              </div>
            )}

            {/* Drag-and-drop Upload Form */}
            {showUploadForm && (
              <form
                onSubmit={handleSubmitWork}
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    {isReuploading ? 'Cập nhật lại bài nộp' : 'Tải lên bài làm của bạn'}
                  </h3>
                  {isReuploading && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsReuploading(false);
                        setPendingFile(null);
                      }}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      Hủy nộp lại
                    </button>
                  )}
                </div>

                {uploadError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
                    {uploadError}
                  </div>
                )}

                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                    dragActive
                      ? 'border-sky-600 bg-sky-50'
                      : 'border-slate-300 bg-slate-50/70 hover:border-sky-400 hover:bg-sky-50/30'
                  }`}
                >
                  <UploadCloud className="h-9 w-9 text-sky-600" />
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    Kéo thả tệp vào đây hoặc bấm để chọn từ thiết bị
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Hỗ trợ: Ảnh chụp sơ đồ (JPG, PNG, WebP), Video thí nghiệm (MP4, WebM), PDF, Word
                    (.doc, .docx)
                  </p>
                  <input
                    type="file"
                    accept="image/*,video/*,.pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => handleFileChosen(e.target.files?.[0])}
                  />
                </label>

                {pendingFile && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-emerald-700">
                      <span className="font-semibold">
                        Đã chọn: {pendingFile.fileName} ({formatFileSize(pendingFile.fileSize)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingFile(null)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Chọn lại tệp khác
                      </button>
                    </div>
                    <SubmissionPreview
                      fileName={pendingFile.fileName}
                      fileType={pendingFile.fileType}
                      fileSize={pendingFile.fileSize}
                      fileDataUrl={pendingFile.fileDataUrl}
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="student-work-note"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Ghi chú bài làm (Trình bày kết quả đo, hiện tượng quan sát...)
                  </label>
                  <textarea
                    id="student-work-note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nhập mô tả ngắn quá trình làm thí nghiệm hoặc giải thích sơ đồ của em..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <Send className="h-4 w-4" />
                    <span>{isReuploading ? 'Cập nhật bài nộp' : 'Nộp bài làm'}</span>
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}
