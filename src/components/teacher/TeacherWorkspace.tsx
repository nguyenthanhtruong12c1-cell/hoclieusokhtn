import { BookOpen, ClipboardCheck, Plus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Lesson } from '../../types';
import { AppShell, NavItem } from '../layout/AppShell';
import { StudentLessonDetail } from '../student/StudentLessonDetail';
import { AssignmentGradingManager } from './AssignmentGradingManager';
import { LessonManager } from './LessonManager';
import { StudentManager } from './StudentManager';

type TeacherSection = 'lessons' | 'assignments' | 'students';

export function TeacherWorkspace() {
  const { data } = useApp();
  const [section, setSection] = useState<TeacherSection>('lessons');
  const [previewLessonId, setPreviewLessonId] = useState<string | null>(null);
  const [addSignal, setAddSignal] = useState({ lessons: 0, assignments: 0, students: 0 });

  const pendingGradeCount = useMemo(
    () => data.submissions.filter((s) => s.grade === null).length,
    [data.submissions]
  );

  const studentCount = useMemo(
    () => data.users.filter((u) => u.role === 'student').length,
    [data.users]
  );

  const previewLesson: Lesson | null = useMemo(
    () => (previewLessonId ? data.lessons.find((l) => l.id === previewLessonId) || null : null),
    [previewLessonId, data.lessons]
  );

  const navItems: NavItem[] = [
    {
      id: 'lessons',
      label: 'Bài học',
      icon: BookOpen,
      badgeCount: data.lessons.length,
    },
    {
      id: 'assignments',
      label: 'Bài tập & Chấm điểm',
      icon: ClipboardCheck,
      badgeCount: pendingGradeCount,
    },
    {
      id: 'students',
      label: 'Học sinh',
      icon: Users,
      badgeCount: studentCount,
    },
  ];

  const breadcrumb = previewLesson
    ? `Bài học / ${previewLesson.title}`
    : section === 'lessons'
      ? 'Bài học'
      : section === 'assignments'
        ? 'Bài tập & Chấm điểm'
        : 'Học sinh';

  const headerAction = previewLesson ? null : (
    <button
      type="button"
      onClick={() => setAddSignal((prev) => ({ ...prev, [section]: prev[section] + 1 }))}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs shadow-sky-600/20 transition-all hover:bg-sky-700 active:scale-[0.99] sm:px-4 sm:text-sm"
    >
      <Plus className="h-4 w-4" />
      <span>
        {section === 'lessons'
          ? 'Tạo bài học'
          : section === 'assignments'
            ? 'Giao bài tập'
            : 'Thêm học sinh'}
      </span>
    </button>
  );

  return (
    <AppShell
      navItems={navItems}
      activeNavId={section}
      onSelectNav={(id) => {
        setPreviewLessonId(null);
        setSection(id as TeacherSection);
      }}
      breadcrumb={breadcrumb}
      headerAction={headerAction}
    >
      {previewLesson ? (
        <StudentLessonDetail
          lesson={previewLesson}
          isTeacherPreview
          onBack={() => setPreviewLessonId(null)}
        />
      ) : section === 'lessons' ? (
        <LessonManager
          triggerAddSignal={addSignal.lessons}
          onPreviewLesson={(lesson) => setPreviewLessonId(lesson.id)}
        />
      ) : section === 'assignments' ? (
        <AssignmentGradingManager triggerAddSignal={addSignal.assignments} />
      ) : (
        <StudentManager triggerAddSignal={addSignal.students} />
      )}
    </AppShell>
  );
}
