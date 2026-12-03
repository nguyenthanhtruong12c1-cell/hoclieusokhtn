import {
  BookOpen,
  Edit3,
  Eye,
  FlaskConical,
  GitBranch,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { GRADES, Grade, Lesson, SUBJECT_META, SUBJECT_ORDER, Subject } from '../../types';
import { formatDateVi } from '../../utils/media';
import { ConfirmModal } from '../common/ConfirmModal';
import { FormulaText } from '../common/FormulaText';
import { SafeImage } from '../common/SafeImage';
import { SubjectIcon } from '../common/SubjectIcon';
import { LessonEditorModal } from './LessonEditorModal';

interface LessonManagerProps {
  triggerAddSignal?: number;
  onPreviewLesson: (lesson: Lesson) => void;
}

export function LessonManager({ triggerAddSignal, onPreviewLesson }: LessonManagerProps) {
  const { data, addLesson, updateLesson, deleteLesson } = useApp();
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | Subject>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | Grade>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lesson | null>(null);

  React.useEffect(() => {
    if (triggerAddSignal && triggerAddSignal > 0) {
      setEditingLesson(null);
      setEditorOpen(true);
    }
  }, [triggerAddSignal]);

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.lessons.filter((lesson) => {
      if (subjectFilter !== 'all' && lesson.subject !== subjectFilter) return false;
      if (gradeFilter !== 'all' && lesson.grade !== gradeFilter) return false;
      if (!q) return true;
      return lesson.title.toLowerCase().includes(q) || lesson.summary.toLowerCase().includes(q);
    });
  }, [data.lessons, search, subjectFilter, gradeFilter]);

  const interactiveMediaCount = useMemo(
    () =>
      data.lessons.filter((l) => l.virtualLab.enabled || l.experimentVideo.enabled).length,
    [data.lessons]
  );

  const totalFlashcards = useMemo(
    () => data.lessons.reduce((sum, l) => sum + l.flashcards.length, 0),
    [data.lessons]
  );

  const hasActiveFilter = subjectFilter !== 'all' || gradeFilter !== 'all' || search.trim() !== '';

  return (
    <div className="space-y-6">
      {/* Compact Overview Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Tổng bài học</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-900">
            {data.lessons.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Thí nghiệm · Video</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <FlaskConical className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-teal-700">
            {interactiveMediaCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Thẻ Flashcard</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
            {totalFlashcards}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1 ring-1 ring-inset ring-slate-200/60">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                subjectFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả
            </button>
            {SUBJECT_ORDER.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  subjectFilter === subj
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/70'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {SUBJECT_META[subj].shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 sm:flex-initial">
            <select
              value={gradeFilter}
              onChange={(e) =>
                setGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as Grade))
              }
              className="h-9 rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/15"
              aria-label="Lọc theo khối lớp"
            >
              <option value="all">Tất cả khối</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  Lớp {g}
                </option>
              ))}
            </select>

            <div className="relative min-w-[200px] flex-1 sm:w-60 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm bài học..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/15"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Lessons Grid */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            {hasActiveFilter ? 'Không tìm thấy bài học phù hợp' : 'Chưa có bài học nào'}
          </h3>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSubjectFilter('all');
                  setGradeFilter('all');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Xóa bộ lọc
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingLesson(null);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs shadow-sky-600/20 transition-all hover:bg-sky-700"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo bài học đầu tiên</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const subj = SUBJECT_META[lesson.subject];
            return (
              <article
                key={lesson.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-md hover:shadow-slate-900/5"
              >
                <div className="aspect-[16/8] w-full overflow-hidden border-b border-slate-100 bg-slate-100">
                  <SafeImage
                    src={lesson.coverImage}
                    alt={lesson.title}
                    subject={lesson.subject}
                    fallbackTitle={`${subj.shortLabel} · Lớp ${lesson.grade}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${subj.accentText}`}
                      >
                        <SubjectIcon subject={lesson.subject} />
                        {subj.label}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-medium text-slate-600">
                        Lớp {lesson.grade}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span>{formatDateVi(lesson.updatedAt)}</span>
                    </div>

                    <h3 className="mt-2 text-lg font-bold leading-snug tracking-tight text-slate-900">
                      <FormulaText text={lesson.title} />
                    </h3>
                    {lesson.summary && (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                        <FormulaText text={lesson.summary} />
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      {(lesson.keyPoints?.length || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                          <span className="font-mono tabular-nums">{lesson.keyPoints?.length}</span>{' '}
                          trọng tâm
                        </span>
                      )}
                      {lesson.virtualLab.enabled && (
                        <span className="inline-flex items-center gap-1 font-medium text-sky-700">
                          <FlaskConical className="h-3.5 w-3.5" />
                          Thí nghiệm ảo
                        </span>
                      )}
                      {lesson.experimentVideo.enabled && (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <Video className="h-3.5 w-3.5" />
                          Video
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="h-3.5 w-3.5 text-teal-600" />
                        Mindmap
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-sky-600" />
                        <span className="font-mono tabular-nums">{lesson.flashcards.length}</span>{' '}
                        thẻ
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => onPreviewLesson(lesson)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Xem</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLesson(lesson);
                        setEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200/80 bg-sky-50/90 px-3 py-1.5 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lesson)}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      aria-label="Xóa bài học"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editorOpen && (
        <LessonEditorModal
          initialLesson={editingLesson}
          onClose={() => setEditorOpen(false)}
          onSave={(payload) => {
            if (editingLesson) {
              updateLesson(editingLesson.id, payload);
            } else {
              addLesson(payload);
            }
            setEditorOpen(false);
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa bài học?"
        description={deleteTarget ? `Xóa bài học "${deleteTarget.title}" và bài tập đi kèm?` : ''}
        confirmLabel="Xóa"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteLesson(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
