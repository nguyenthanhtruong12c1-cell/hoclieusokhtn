export type UserRole = 'teacher' | 'student';
export type AccountStatus = 'active' | 'locked';

// 4 chủ đề Khoa học Tự nhiên theo Chương trình GDPT 2018
export type Subject = 'matter' | 'living' | 'energy' | 'earth';
export type Grade = 6 | 7 | 8 | 9;

export interface UserAccount {
  id: string;
  fullName: string;
  username: string;
  password: string;
  role: UserRole;
  className: string;
  status: AccountStatus;
  createdAt: string;
}

export interface MindmapLeaf {
  id: string;
  label: string;
  note?: string;
}

export interface MindmapBranch {
  id: string;
  title: string;
  tone: 'sky' | 'emerald' | 'teal' | 'amber';
  children: MindmapLeaf[];
}

export interface MindmapData {
  rootTitle: string;
  rootSubtitle?: string;
  imageUrl?: string;
  imageCaption?: string;
  branches: MindmapBranch[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
}

export interface VirtualLabConfig {
  enabled: boolean;
  title: string;
  embedUrl: string;
  instructions: string;
}

export interface ExperimentVideoConfig {
  enabled: boolean;
  title: string;
  videoUrl: string;
  homeGuideSteps: string[];
}

export type LessonKeyPointTone = 'concept' | 'formula' | 'important' | 'example';

export interface LessonKeyPoint {
  id: string;
  title: string;
  content: string;
  tone: LessonKeyPointTone;
}

export interface Lesson {
  id: string;
  title: string;
  subject: Subject;
  grade: Grade;
  summary: string;
  coverImage?: string;
  keyPoints?: LessonKeyPoint[];
  virtualLab: VirtualLabConfig;
  experimentVideo: ExperimentVideoConfig;
  mindmap: MindmapData;
  flashcards: FlashcardItem[];
  updatedAt: string;
}

export interface Assignment {
  id: string;
  lessonId: string;
  grade?: Grade;
  title: string;
  requirements: string;
  dueDate: string; // YYYY-MM-DD
  createdAt: string;
}

export type SubmissionFileType = 'image' | 'video' | 'pdf' | 'document';

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileName: string;
  fileType: SubmissionFileType;
  fileSize: number;
  fileDataUrl: string;
  studentNote: string;
  submittedAt: string;
  grade: number | null;
  teacherFeedback: string;
  gradedAt: string | null;
}

export type FlashcardStatus = 'remembered' | 'review';

export type FlashcardProgressMap = Record<string, Record<string, FlashcardStatus>>;

export interface AppStateData {
  users: UserAccount[];
  lessons: Lesson[];
  assignments: Assignment[];
  submissions: Submission[];
  flashcardProgress: FlashcardProgressMap;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const SUBJECT_ORDER: Subject[] = ['matter', 'living', 'energy', 'earth'];

export const SUBJECT_META: Record<
  Subject,
  {
    label: string;
    shortLabel: string;
    accentText: string;
    accentBg: string;
    border: string;
    gradient: string;
  }
> = {
  matter: {
    label: 'Chất và sự biến đổi của chất',
    shortLabel: 'Chất & Biến đổi',
    accentText: 'text-teal-700',
    accentBg: 'bg-teal-50',
    border: 'border-teal-200',
    gradient: 'from-teal-50 via-white to-cyan-50 text-teal-700',
  },
  living: {
    label: 'Vật sống',
    shortLabel: 'Vật sống',
    accentText: 'text-emerald-700',
    accentBg: 'bg-emerald-50',
    border: 'border-emerald-200',
    gradient: 'from-emerald-50 via-white to-green-50 text-emerald-700',
  },
  energy: {
    label: 'Năng lượng và sự biến đổi',
    shortLabel: 'Năng lượng',
    accentText: 'text-sky-700',
    accentBg: 'bg-sky-50',
    border: 'border-sky-200',
    gradient: 'from-sky-50 via-white to-blue-50 text-sky-700',
  },
  earth: {
    label: 'Trái Đất và bầu trời',
    shortLabel: 'Trái Đất & Bầu trời',
    accentText: 'text-indigo-700',
    accentBg: 'bg-indigo-50',
    border: 'border-indigo-200',
    gradient: 'from-indigo-50 via-white to-sky-50 text-indigo-700',
  },
};

export const GRADES: Grade[] = [6, 7, 8, 9];
