import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  FlaskConical,
  GitBranch,
  Layers,
  Search,
  Sparkles,
  Video,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Lesson, SUBJECT_META, SUBJECT_ORDER, Subject } from '../../types';
import {
  filterAssignmentsForGrade,
  filterLessonsForGrade,
  getStudentGrade,
} from '../../utils/grade';
import { FormulaText } from '../common/FormulaText';
import { SafeImage } from '../common/SafeImage';
import { SubjectIcon } from '../common/SubjectIcon';

interface StudentLessonListProps {
  onOpenLesson: (lesson: Lesson) => void;
  onGoToAssignments: () => void;
}

export function StudentLessonList({
  onOpenLesson,
  onGoToAssignments,
}: StudentLessonListProps) {
  const { data, currentUser } = useApp();
  const [subjectFilter, setSubjectFilter] = useState<'all' | Subject>('all');
  const [search, setSearch] = useState('');

  const studentGrade = useMemo(() => getStudentGrade(currentUser), [currentUser]);

  const gradeLessons = useMemo(
    () => filterLessonsForGrade(data.lessons, studentGrade),
    [data.lessons, studentGrade]
  );

  const gradeAssignments = useMemo(
    () => filterAssignmentsForGrade(data.assignments, data.lessons, studentGrade),
    [data.assignments, data.lessons, studentGrade]
  );

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gradeLessons.filter((lesson) => {
      if (subjectFilter !== 'all' && lesson.subject !== subjectFilter) return false;
      if (!q) return true;
      return lesson.title.toLowerCase().includes(q) || lesson.summary.toLowerCase().includes(q);
    });
  }, [gradeLessons, subjectFilter, search]);

  const totalFlashcards = useMemo(
    () => gradeLessons.reduce((sum, l) => sum + l.flashcards.length, 0),
    [gradeLessons]
  );

  const totalRemembered = useMemo(() => {
    if (!currentUser) return 0;
    return gradeLessons.reduce((sum, l) => {
      const map = data.flashcardProgress[`${currentUser.id}::${l.id}`] || {};
      return sum + l.flashcards.filter((c) => map[c.id] === 'remembered').length;
    }, 0);
  }, [gradeLessons, data.flashcardProgress, currentUser]);

  const pendingAssignmentsCount = useMemo(() => {
    if (!currentUser) return 0;
    return gradeAssignments.filter(
      (a) =>
        !data.submissions.some((s) => s.assignmentId === a.id && s.studentId === currentUser.id)
    ).length;
  }, [gradeAssignments, data.submissions, currentUser]);

  return (
    <div className="space-y-6">
      {/* Compact Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              {studentGrade ? `Bài học khối ${studentGrade}` : 'Bài học'}
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-900">
            {gradeLessons.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Thẻ đã nhớ</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
            {totalRemembered}/{totalFlashcards}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToAssignments}
          className="rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-sky-300 hover:bg-sky-50/30 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Bài tập chờ nộp</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-900">
            {pendingAssignmentsCount}
          </p>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-4">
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
          {studentGrade && (
            <span className="inline-flex h-9 items-center rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 font-mono text-xs font-semibold text-emerald-800">
              Khối {studentGrade}
            </span>
          )}

          <div className="relative min-w-[200px] flex-1 sm:w-60 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bài học..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/15"
            />
          </div>
        </div>
      </div>

      {/* Lessons Grid */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <BookOpen className="h-6 w-6" />
          </div>
          <p className="mt-4 text-base font-bold text-slate-900">
            {studentGrade
              ? `Chưa có bài học nào cho Khối ${studentGrade}`
              : 'Chưa có bài học nào'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const subj = SUBJECT_META[lesson.subject];
            const progressMap = currentUser
              ? data.flashcardProgress[`${currentUser.id}::${lesson.id}`] || {}
              : {};
            const remembered = lesson.flashcards.filter(
              (c) => progressMap[c.id] === 'remembered'
            ).length;
            const percent =
              lesson.flashcards.length > 0
                ? Math.round((remembered / lesson.flashcards.length) * 100)
                : 0;

            return (
              <article
                key={lesson.id}
                onClick={() => onOpenLesson(lesson)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenLesson(lesson);
                  }
                }}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/90 hover:shadow-md hover:shadow-slate-900/5"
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
                      <span className={`inline-flex items-center gap-1 font-semibold ${subj.accentText}`}>
                        <SubjectIcon subject={lesson.subject} />
                        {subj.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">Lớp {lesson.grade}</span>
                    </div>

                    <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-sky-700">
                      <FormulaText text={lesson.title} />
                    </h3>
                    {lesson.summary && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                        <FormulaText text={lesson.summary} />
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                      {(lesson.keyPoints?.length || 0) > 0 && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                          Trọng tâm
                        </span>
                      )}
                      {lesson.virtualLab.enabled && (
                        <span className="inline-flex items-center gap-1 text-sky-700">
                          <FlaskConical className="h-3.5 w-3.5" />
                          Thí nghiệm ảo
                        </span>
                      )}
                      {lesson.experimentVideo.enabled && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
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
                        Flashcard
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-emerald-700">
                        {remembered}/{lesson.flashcards.length} ({percent}%)
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-sky-700">
                        <span>Vào học</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
