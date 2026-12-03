import { Assignment, Grade, Lesson, UserAccount } from '../types';

/**
 * Extracts middle-school grade (6 | 7 | 8 | 9) from className (e.g. "8A", "Lớp 7/2", "6B1")
 * or falls back to username format ("hs8a01").
 */
export function extractGradeFromText(text?: string): Grade | null {
  if (!text) return null;
  const trimmed = text.trim();
  if (!trimmed) return null;

  // Prefer leading digit or digit right after "lớp"/"lop"/"khối"/"khoi"/"hs"
  const targetedMatch = trimmed.match(/(?:^|(?:l[ớo]p|kh[ốo]i|hs)\s*)([6-9])\b|(?:^|(?:l[ớo]p|kh[ốo]i|hs)\s*)([6-9])(?=[a-zA-Z\/\-\s_]|$)/i);
  const digit = targetedMatch?.[1] || targetedMatch?.[2];
  if (digit) {
    return Number(digit) as Grade;
  }

  // Fallback: first standalone 6-9 digit
  const fallbackMatch = trimmed.match(/([6-9])/);
  if (fallbackMatch) {
    return Number(fallbackMatch[1]) as Grade;
  }

  return null;
}

export function getStudentGrade(user: UserAccount | null | undefined): Grade | null {
  if (!user || user.role !== 'student') return null;
  return extractGradeFromText(user.className) ?? extractGradeFromText(user.username);
}

export function getAssignmentGrade(assignment: Assignment, lessons: Lesson[]): Grade | null {
  if (assignment.lessonId) {
    const linked = lessons.find((l) => l.id === assignment.lessonId);
    if (linked) return linked.grade;
  }
  if (assignment.grade) return assignment.grade;
  return extractGradeFromText(assignment.title);
}

export function filterLessonsForGrade(lessons: Lesson[], grade: Grade | null): Lesson[] {
  if (grade === null) return lessons;
  return lessons.filter((lesson) => lesson.grade === grade);
}

export function filterAssignmentsForGrade(
  assignments: Assignment[],
  lessons: Lesson[],
  grade: Grade | null
): Assignment[] {
  if (grade === null) return assignments;
  return assignments.filter((asg) => getAssignmentGrade(asg, lessons) === grade);
}
