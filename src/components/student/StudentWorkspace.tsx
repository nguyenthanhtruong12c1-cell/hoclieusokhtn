import { BookOpen, ClipboardList } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Lesson } from '../../types';
import {
  filterAssignmentsForGrade,
  filterLessonsForGrade,
  getStudentGrade,
} from '../../utils/grade';
import { AppShell, NavItem } from '../layout/AppShell';
import { StudentAssignmentList } from './StudentAssignmentList';
import { StudentLessonDetail } from './StudentLessonDetail';
import { StudentLessonList } from './StudentLessonList';

type StudentSection = 'learn' | 'assignments';

export function StudentWorkspace() {
  const { data, currentUser } = useApp();
  const [section, setSection] = useState<StudentSection>('learn');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [focusedAssignmentId, setFocusedAssignmentId] = useState<string | null>(null);

  const studentGrade = useMemo(() => getStudentGrade(currentUser), [currentUser]);

  const gradeLessons = useMemo(
    () => filterLessonsForGrade(data.lessons, studentGrade),
    [data.lessons, studentGrade]
  );

  const gradeAssignments = useMemo(
    () => filterAssignmentsForGrade(data.assignments, data.lessons, studentGrade),
    [data.assignments, data.lessons, studentGrade]
  );

  const activeLesson: Lesson | null = useMemo(
    () => (activeLessonId ? gradeLessons.find((l) => l.id === activeLessonId) || null : null),
    [activeLessonId, gradeLessons]
  );

  const unsubmittedCount = useMemo(() => {
    if (!currentUser) return 0;
    return gradeAssignments.filter(
      (a) =>
        !data.submissions.some((s) => s.assignmentId === a.id && s.studentId === currentUser.id)
    ).length;
  }, [gradeAssignments, data.submissions, currentUser]);

  const navItems: NavItem[] = [
    {
      id: 'learn',
      label: 'Bài học',
      icon: BookOpen,
      badgeCount: gradeLessons.length,
    },
    {
      id: 'assignments',
      label: 'Bài tập',
      icon: ClipboardList,
      badgeCount: unsubmittedCount,
    },
  ];

  const gradeSuffix = studentGrade ? ` · Khối ${studentGrade}` : '';
  const breadcrumb =
    section === 'learn' && activeLesson
      ? `Bài học / ${activeLesson.title}`
      : section === 'learn'
        ? `Bài học${gradeSuffix}`
        : `Bài tập${gradeSuffix}`;

  return (
    <AppShell
      navItems={navItems}
      activeNavId={section}
      onSelectNav={(id) => {
        setSection(id as StudentSection);
        if (id === 'learn') {
          setActiveLessonId(null);
        }
      }}
      breadcrumb={breadcrumb}
    >
      {section === 'learn' ? (
        activeLesson ? (
          <StudentLessonDetail
            lesson={activeLesson}
            onBack={() => setActiveLessonId(null)}
            onGoToAssignment={(assignmentId) => {
              setFocusedAssignmentId(assignmentId);
              setSection('assignments');
            }}
          />
        ) : (
          <StudentLessonList
            onOpenLesson={(lesson) => setActiveLessonId(lesson.id)}
            onGoToAssignments={() => setSection('assignments')}
          />
        )
      ) : (
        <StudentAssignmentList initialAssignmentId={focusedAssignmentId} />
      )}
    </AppShell>
  );
}
