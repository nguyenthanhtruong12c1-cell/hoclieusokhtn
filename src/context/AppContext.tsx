import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialData } from '../data/mockData';
import {
  AccountStatus,
  AppStateData,
  Assignment,
  FlashcardProgressMap,
  FlashcardStatus,
  Lesson,
  Submission,
  SubmissionFileType,
  ToastMessage,
  UserAccount,
} from '../types';
import { generateId } from '../utils/media';

const STORAGE_KEY = 'ssci_lms_state_v2';
const SESSION_KEY = 'ssci_lms_current_user_id_v2';

// Remove legacy mock keys so old sample data never leaks back
const LEGACY_KEYS = ['khtn_edtech_lms_state_v1', 'khtn_edtech_lms_current_user_id_v1'];

export function normalizeClassCode(className: string): string {
  const cleaned = className
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return cleaned || 'hs';
}

export function computeNextStudentCredentials(
  className: string,
  existingUsernames: Set<string>,
  startIndex = 1
): { username: string; password: string; stt: number } {
  const cls = normalizeClassCode(className);
  let stt = Math.max(1, startIndex);
  while (true) {
    const padded = String(stt).padStart(2, '0');
    const candidate = `hs${cls}${padded}`;
    if (!existingUsernames.has(candidate)) {
      return { username: candidate, password: candidate, stt };
    }
    stt += 1;
  }
}

interface SubmitWorkPayload {
  fileName: string;
  fileType: SubmissionFileType;
  fileSize: number;
  fileDataUrl: string;
  studentNote: string;
}

interface BulkStudentInput {
  fullName: string;
  className: string;
}

interface AppContextValue {
  data: AppStateData;
  currentUser: UserAccount | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  changeOwnPassword: (
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  clearAllStudents: () => void;

  // Teacher: Student Management
  addStudent: (payload: {
    fullName: string;
    className: string;
    status?: AccountStatus;
  }) => { ok: boolean; error?: string; created?: UserAccount };
  addStudentsBulk: (
    items: BulkStudentInput[]
  ) => { ok: boolean; created: UserAccount[]; error?: string };
  updateStudent: (
    studentId: string,
    payload: {
      fullName: string;
      className: string;
      username: string;
      password: string;
      status: AccountStatus;
    }
  ) => { ok: boolean; error?: string };
  deleteStudent: (studentId: string) => void;

  // Teacher: Lesson Management
  addLesson: (lesson: Omit<Lesson, 'id' | 'updatedAt'>) => Lesson;
  updateLesson: (lessonId: string, lesson: Omit<Lesson, 'id' | 'updatedAt'>) => void;
  deleteLesson: (lessonId: string) => void;

  // Teacher: Assignment & Grading
  addAssignment: (payload: Omit<Assignment, 'id' | 'createdAt'>) => Assignment;
  updateAssignment: (assignmentId: string, payload: Omit<Assignment, 'id' | 'createdAt'>) => void;
  deleteAssignment: (assignmentId: string) => void;
  gradeSubmission: (submissionId: string, grade: number, teacherFeedback: string) => void;

  // Student: Learning & Submissions
  submitAssignment: (assignmentId: string, payload: SubmitWorkPayload) => void;
  setFlashcardStatus: (lessonId: string, cardId: string, status: FlashcardStatus) => void;
  resetLessonFlashcards: (lessonId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadStoredData(): AppStateData {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as AppStateData;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.lessons)) {
      return createInitialData();
    }
    // Ensure admin teacher longchau always exists
    if (!parsed.users.some((u) => u.username === 'longchau' && u.role === 'teacher')) {
      return createInitialData();
    }
    return parsed;
  } catch {
    return createInitialData();
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppStateData>(() => loadStoredData());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors for oversized local attachments
    }
  }, [data]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(SESSION_KEY, currentUserId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }, [currentUserId]);

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    const found = data.users.find((u) => u.id === currentUserId);
    if (!found || found.status === 'locked') return null;
    return found;
  }, [currentUserId, data.users]);

  const login = useCallback(
    (username: string, password: string) => {
      const normalized = username.trim().toLowerCase();
      const user = data.users.find((u) => u.username.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'Tên đăng nhập không tồn tại.' };
      }
      if (user.password !== password) {
        return { ok: false, error: 'Mật khẩu chưa chính xác.' };
      }
      if (user.status === 'locked') {
        return {
          ok: false,
          error: 'Tài khoản đang bị tạm khóa.',
        };
      }
      setCurrentUserId(user.id);
      showToast(`Xin chào ${user.fullName}!`, 'success');
      return { ok: true };
    },
    [data.users, showToast]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    showToast('Đã đăng xuất.', 'info');
  }, [showToast]);

  const changeOwnPassword: AppContextValue['changeOwnPassword'] = useCallback(
    (currentPassword, newPassword) => {
      if (!currentUser) {
        return { ok: false, error: 'Chưa đăng nhập.' };
      }
      if (currentUser.password !== currentPassword) {
        return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
      }
      const trimmedNew = newPassword.trim();
      if (trimmedNew.length < 4) {
        return { ok: false, error: 'Mật khẩu mới cần tối thiểu 4 ký tự.' };
      }
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, password: trimmedNew } : u
        ),
      }));
      showToast('Đã đổi mật khẩu thành công.', 'success');
      return { ok: true };
    },
    [currentUser, showToast]
  );

  const clearAllStudents = useCallback(() => {
    setData((prev) => {
      const remainingTeachers = prev.users.filter((u) => u.role !== 'student');
      const teacherIds = new Set(remainingTeachers.map((u) => u.id));
      const nextProgress: FlashcardProgressMap = {};
      Object.entries(prev.flashcardProgress).forEach(([key, val]) => {
        const ownerId = key.split('::')[0];
        if (teacherIds.has(ownerId)) {
          nextProgress[key] = val;
        }
      });
      return {
        ...prev,
        users: remainingTeachers,
        submissions: [],
        flashcardProgress: nextProgress,
      };
    });
    showToast('Đã xóa toàn bộ tài khoản và dữ liệu học sinh.', 'info');
  }, [showToast]);

  // Teacher: Add single student with auto-generated hs+lớp+stt credentials
  const addStudent: AppContextValue['addStudent'] = useCallback(
    (payload) => {
      const fullName = payload.fullName.trim();
      const className = payload.className.trim();
      if (!fullName || !className) {
        return { ok: false, error: 'Vui lòng nhập họ tên và lớp.' };
      }

      const existingSet = new Set(data.users.map((u) => u.username.toLowerCase()));
      const { username, password } = computeNextStudentCredentials(className, existingSet, 1);

      const created: UserAccount = {
        id: generateId('u_student'),
        fullName,
        className,
        username,
        password,
        role: 'student',
        status: payload.status || 'active',
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, users: [...prev.users, created] }));
      showToast(`Đã tạo tài khoản ${username} cho ${fullName}.`, 'success');
      return { ok: true, created };
    },
    [data.users, showToast]
  );

  // Teacher: Bulk add students from pasted list or Excel/CSV
  const addStudentsBulk: AppContextValue['addStudentsBulk'] = useCallback(
    (items) => {
      const validItems = items
        .map((it) => ({ fullName: it.fullName.trim(), className: it.className.trim() }))
        .filter((it) => it.fullName.length > 0 && it.className.length > 0);

      if (validItems.length === 0) {
        return { ok: false, created: [], error: 'Không có học sinh hợp lệ trong danh sách.' };
      }

      const existingSet = new Set(data.users.map((u) => u.username.toLowerCase()));
      const now = new Date().toISOString();
      const created: UserAccount[] = validItems.map((it) => {
        const { username, password } = computeNextStudentCredentials(it.className, existingSet, 1);
        existingSet.add(username);
        return {
          id: generateId('u_student'),
          fullName: it.fullName,
          className: it.className,
          username,
          password,
          role: 'student',
          status: 'active',
          createdAt: now,
        };
      });

      setData((prev) => ({ ...prev, users: [...prev.users, ...created] }));
      showToast(`Đã tự động tạo ${created.length} tài khoản học sinh.`, 'success');
      return { ok: true, created };
    },
    [data.users, showToast]
  );

  const updateStudent: AppContextValue['updateStudent'] = useCallback(
    (studentId, payload) => {
      const normalizedUsername = payload.username.trim().toLowerCase();
      if (!payload.fullName.trim() || !normalizedUsername || !payload.password.trim()) {
        return { ok: false, error: 'Vui lòng điền đầy đủ thông tin.' };
      }
      const duplicate = data.users.some(
        (u) => u.id !== studentId && u.username.toLowerCase() === normalizedUsername
      );
      if (duplicate) {
        return { ok: false, error: 'Tên đăng nhập này đã tồn tại.' };
      }
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === studentId
            ? {
                ...u,
                fullName: payload.fullName.trim(),
                className: payload.className.trim(),
                username: normalizedUsername,
                password: payload.password.trim(),
                status: payload.status,
              }
            : u
        ),
      }));
      showToast(`Đã cập nhật tài khoản ${payload.fullName.trim()}.`, 'success');
      return { ok: true };
    },
    [data.users, showToast]
  );

  const deleteStudent = useCallback(
    (studentId: string) => {
      const target = data.users.find((u) => u.id === studentId);
      setData((prev) => {
        const nextProgress: FlashcardProgressMap = {};
        Object.entries(prev.flashcardProgress).forEach(([key, val]) => {
          if (!key.startsWith(`${studentId}::`)) {
            nextProgress[key] = val;
          }
        });
        return {
          ...prev,
          users: prev.users.filter((u) => u.id !== studentId),
          submissions: prev.submissions.filter((s) => s.studentId !== studentId),
          flashcardProgress: nextProgress,
        };
      });
      if (target) {
        showToast(`Đã xóa học sinh ${target.fullName}.`, 'info');
      }
    },
    [data.users, showToast]
  );

  // Teacher: Lessons
  const addLesson: AppContextValue['addLesson'] = useCallback(
    (lessonPayload) => {
      const newLesson: Lesson = {
        ...lessonPayload,
        id: generateId('lesson'),
        updatedAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, lessons: [newLesson, ...prev.lessons] }));
      showToast(`Đã tạo bài học "${newLesson.title}".`, 'success');
      return newLesson;
    },
    [showToast]
  );

  const updateLesson: AppContextValue['updateLesson'] = useCallback(
    (lessonId, lessonPayload) => {
      setData((prev) => ({
        ...prev,
        lessons: prev.lessons.map((item) =>
          item.id === lessonId
            ? { ...lessonPayload, id: lessonId, updatedAt: new Date().toISOString() }
            : item
        ),
      }));
      showToast(`Đã lưu bài học "${lessonPayload.title}".`, 'success');
    },
    [showToast]
  );

  const deleteLesson = useCallback(
    (lessonId: string) => {
      const target = data.lessons.find((l) => l.id === lessonId);
      setData((prev) => {
        const remainingAssignments = prev.assignments.filter((a) => a.lessonId !== lessonId);
        const remainingAssignmentIds = new Set(remainingAssignments.map((a) => a.id));
        return {
          ...prev,
          lessons: prev.lessons.filter((l) => l.id !== lessonId),
          assignments: remainingAssignments,
          submissions: prev.submissions.filter((s) => remainingAssignmentIds.has(s.assignmentId)),
        };
      });
      if (target) {
        showToast(`Đã xóa bài học "${target.title}".`, 'info');
      }
    },
    [data.lessons, showToast]
  );

  // Teacher: Assignments & Grading
  const addAssignment: AppContextValue['addAssignment'] = useCallback(
    (payload) => {
      const created: Assignment = {
        ...payload,
        id: generateId('asg'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, assignments: [created, ...prev.assignments] }));
      showToast(`Đã giao bài tập "${created.title}".`, 'success');
      return created;
    },
    [showToast]
  );

  const updateAssignment: AppContextValue['updateAssignment'] = useCallback(
    (assignmentId, payload) => {
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === assignmentId ? { ...a, ...payload } : a
        ),
      }));
      showToast('Đã cập nhật bài tập.', 'success');
    },
    [showToast]
  );

  const deleteAssignment = useCallback(
    (assignmentId: string) => {
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.filter((a) => a.id !== assignmentId),
        submissions: prev.submissions.filter((s) => s.assignmentId !== assignmentId),
      }));
      showToast('Đã xóa bài tập.', 'info');
    },
    [showToast]
  );

  const gradeSubmission = useCallback(
    (submissionId: string, grade: number, teacherFeedback: string) => {
      const clampedGrade = Math.max(0, Math.min(10, Math.round(grade * 100) / 100));
      setData((prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                grade: clampedGrade,
                teacherFeedback: teacherFeedback.trim(),
                gradedAt: new Date().toISOString(),
              }
            : s
        ),
      }));
      showToast(`Đã chấm ${clampedGrade}/10 điểm.`, 'success');
    },
    [showToast]
  );

  // Student: Submissions & Flashcards
  const submitAssignment = useCallback(
    (assignmentId: string, payload: SubmitWorkPayload) => {
      if (!currentUser) return;
      const now = new Date().toISOString();
      setData((prev) => {
        const existing = prev.submissions.find(
          (s) => s.assignmentId === assignmentId && s.studentId === currentUser.id
        );
        if (existing) {
          const updated: Submission = {
            ...existing,
            ...payload,
            submittedAt: now,
            grade: null,
            teacherFeedback: '',
            gradedAt: null,
          };
          return {
            ...prev,
            submissions: prev.submissions.map((s) => (s.id === existing.id ? updated : s)),
          };
        }
        const created: Submission = {
          id: generateId('sub'),
          assignmentId,
          studentId: currentUser.id,
          ...payload,
          submittedAt: now,
          grade: null,
          teacherFeedback: '',
          gradedAt: null,
        };
        return { ...prev, submissions: [created, ...prev.submissions] };
      });
      showToast('Đã nộp bài thành công!', 'success');
    },
    [currentUser, showToast]
  );

  const setFlashcardStatus = useCallback(
    (lessonId: string, cardId: string, status: FlashcardStatus) => {
      if (!currentUser) return;
      const key = `${currentUser.id}::${lessonId}`;
      setData((prev) => ({
        ...prev,
        flashcardProgress: {
          ...prev.flashcardProgress,
          [key]: {
            ...(prev.flashcardProgress[key] || {}),
            [cardId]: status,
          },
        },
      }));
    },
    [currentUser]
  );

  const resetLessonFlashcards = useCallback(
    (lessonId: string) => {
      if (!currentUser) return;
      const key = `${currentUser.id}::${lessonId}`;
      setData((prev) => {
        const next = { ...prev.flashcardProgress };
        delete next[key];
        return { ...prev, flashcardProgress: next };
      });
      showToast('Đã đặt lại tiến độ thẻ.', 'info');
    },
    [currentUser, showToast]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      data,
      currentUser,
      toasts,
      dismissToast,
      showToast,
      login,
      logout,
      changeOwnPassword,
      clearAllStudents,
      addStudent,
      addStudentsBulk,
      updateStudent,
      deleteStudent,
      addLesson,
      updateLesson,
      deleteLesson,
      addAssignment,
      updateAssignment,
      deleteAssignment,
      gradeSubmission,
      submitAssignment,
      setFlashcardStatus,
      resetLessonFlashcards,
    }),
    [
      data,
      currentUser,
      toasts,
      dismissToast,
      showToast,
      login,
      logout,
      changeOwnPassword,
      clearAllStudents,
      addStudent,
      addStudentsBulk,
      updateStudent,
      deleteStudent,
      addLesson,
      updateLesson,
      deleteLesson,
      addAssignment,
      updateAssignment,
      deleteAssignment,
      gradeSubmission,
      submitAssignment,
      setFlashcardStatus,
      resetLessonFlashcards,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp phải được gọi bên trong AppProvider');
  return ctx;
}
