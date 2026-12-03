import {
  FlashcardItem,
  Grade,
  Lesson,
  LessonKeyPoint,
  LessonKeyPointTone,
  MindmapBranch,
  Subject,
} from '../types';
import { generateFlashcardsFromLesson } from './flashcardGenerator';
import { generateId } from './media';

export type LessonDraft = Omit<Lesson, 'id' | 'updatedAt'>;

export interface ParsedLessonJsonResult {
  ok: boolean;
  lessons: LessonDraft[];
  error?: string;
}

const VALID_GRADES: Grade[] = [6, 7, 8, 9];
const VALID_BRANCH_TONES: MindmapBranch['tone'][] = ['sky', 'emerald', 'teal', 'amber'];
const VALID_KEYPOINT_TONES: LessonKeyPointTone[] = ['concept', 'formula', 'important', 'example'];

function normalizeSubject(raw: unknown, fallback: Subject = 'matter'): Subject {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim().toLowerCase();
  if (s === 'matter' || s === 'living' || s === 'energy' || s === 'earth') {
    return s;
  }
  if (s.includes('chất') || s.includes('hóa') || s.includes('hoa') || s.includes('chem')) {
    return 'matter';
  }
  if (s.includes('sống') || s.includes('song') || s.includes('sinh') || s.includes('bio')) {
    return 'living';
  }
  if (s.includes('năng') || s.includes('nang') || s.includes('lý') || s.includes('ly') || s.includes('phys')) {
    return 'energy';
  }
  if (s.includes('trái đất') || s.includes('trai dat') || s.includes('bầu trời') || s.includes('thiên văn')) {
    return 'earth';
  }
  return fallback;
}

function normalizeGrade(raw: unknown, fallback: Grade = 8): Grade {
  const n = Number(raw);
  if (VALID_GRADES.includes(n as Grade)) {
    return n as Grade;
  }
  return fallback;
}

function normalizeKeyPointTone(raw: unknown): LessonKeyPointTone {
  if (typeof raw === 'string') {
    const t = raw.trim().toLowerCase();
    if (VALID_KEYPOINT_TONES.includes(t as LessonKeyPointTone)) {
      return t as LessonKeyPointTone;
    }
    if (t.includes('công thức') || t.includes('cong thuc') || t.includes('pthh')) return 'formula';
    if (t.includes('trọng tâm') || t.includes('lưu ý') || t.includes('ghi nhớ') || t.includes('warn')) {
      return 'important';
    }
    if (t.includes('ví dụ') || t.includes('vi du')) return 'example';
  }
  return 'concept';
}

function parseKeyPoints(raw: unknown): LessonKeyPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (typeof item === 'string' && item.trim()) {
        return {
          id: generateId('kp'),
          title: 'Kiến thức trọng tâm',
          content: item.trim(),
          tone: 'important' as LessonKeyPointTone,
        };
      }
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const title = String(obj.title ?? obj.heading ?? obj.label ?? '').trim();
      const content = String(obj.content ?? obj.text ?? obj.body ?? obj.description ?? '').trim();
      if (!title && !content) return null;
      return {
        id: generateId('kp'),
        title: title || 'Kiến thức trọng tâm',
        content,
        tone: normalizeKeyPointTone(obj.tone ?? obj.type ?? obj.kind),
      };
    })
    .filter((item): item is LessonKeyPoint => Boolean(item));
}

function parseMindmapBranches(raw: unknown): MindmapBranch[] {
  if (!Array.isArray(raw)) return [];
  const branches: MindmapBranch[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const title = String(obj.title ?? obj.name ?? '').trim();
    const rawTone = String(obj.tone ?? '').trim();
    const tone: MindmapBranch['tone'] = VALID_BRANCH_TONES.includes(
      rawTone as MindmapBranch['tone']
    )
      ? (rawTone as MindmapBranch['tone'])
      : VALID_BRANCH_TONES[idx % VALID_BRANCH_TONES.length];

    const rawChildren = Array.isArray(obj.children)
      ? obj.children
      : Array.isArray(obj.items)
        ? obj.items
        : [];

    const children: MindmapBranch['children'] = [];
    rawChildren.forEach((child) => {
      if (typeof child === 'string' && child.trim()) {
        children.push({ id: generateId('lf'), label: child.trim(), note: '' });
        return;
      }
      if (!child || typeof child !== 'object') return;
      const cObj = child as Record<string, unknown>;
      const label = String(cObj.label ?? cObj.title ?? cObj.keyword ?? '').trim();
      const note = String(cObj.note ?? cObj.detail ?? cObj.content ?? '').trim();
      if (!label) return;
      children.push({ id: generateId('lf'), label, note });
    });

    if (!title && children.length === 0) return;
    branches.push({
      id: generateId('br'),
      title: title || `${idx + 1}. Nhánh kiến thức`,
      tone,
      children,
    });
  });
  return branches;
}

function parseFlashcards(raw: unknown): FlashcardItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const front = String(obj.front ?? obj.question ?? obj.q ?? '').trim();
      const back = String(obj.back ?? obj.answer ?? obj.a ?? '').trim();
      if (!front || !back) return null;
      return {
        id: generateId('fc'),
        front,
        back,
      };
    })
    .filter((c): c is FlashcardItem => Boolean(c));
}

function normalizeSingleLesson(
  raw: Record<string, unknown>,
  baseDraft?: LessonDraft
): LessonDraft | null {
  const title = String(raw.title ?? raw.name ?? baseDraft?.title ?? '').trim();
  if (!title) return null;

  const subject = normalizeSubject(raw.subject ?? raw.theme, baseDraft?.subject ?? 'matter');
  const grade = normalizeGrade(raw.grade, baseDraft?.grade ?? 8);
  const summary =
    raw.summary !== undefined
      ? String(raw.summary ?? '').trim()
      : raw.description !== undefined
        ? String(raw.description ?? '').trim()
        : baseDraft?.summary ?? '';
  const coverImage =
    raw.coverImage !== undefined ? String(raw.coverImage ?? '').trim() : baseDraft?.coverImage ?? '';

  const parsedKeyPoints =
    raw.keyPoints !== undefined
      ? parseKeyPoints(raw.keyPoints)
      : raw.highlights !== undefined
        ? parseKeyPoints(raw.highlights)
        : raw.sections !== undefined
          ? parseKeyPoints(raw.sections)
          : baseDraft?.keyPoints ?? [];

  const rawLab =
    raw.virtualLab && typeof raw.virtualLab === 'object'
      ? (raw.virtualLab as Record<string, unknown>)
      : null;
  const virtualLab = rawLab
    ? {
        enabled: Boolean(rawLab.enabled ?? rawLab.embedUrl),
        title: String(rawLab.title ?? 'Thí nghiệm ảo').trim() || 'Thí nghiệm ảo',
        embedUrl: String(rawLab.embedUrl ?? rawLab.url ?? '').trim(),
        instructions: String(rawLab.instructions ?? '').trim(),
      }
    : baseDraft?.virtualLab ?? {
        enabled: false,
        title: 'Thí nghiệm ảo',
        embedUrl: '',
        instructions: '',
      };

  const rawVideo =
    raw.experimentVideo && typeof raw.experimentVideo === 'object'
      ? (raw.experimentVideo as Record<string, unknown>)
      : null;
  const experimentVideo = rawVideo
    ? {
        enabled: Boolean(rawVideo.enabled ?? rawVideo.videoUrl),
        title: String(rawVideo.title ?? 'Video thực nghiệm').trim() || 'Video thực nghiệm',
        videoUrl: String(rawVideo.videoUrl ?? rawVideo.url ?? '').trim(),
        homeGuideSteps: Array.isArray(rawVideo.homeGuideSteps)
          ? rawVideo.homeGuideSteps.map((s) => String(s ?? '').trim()).filter(Boolean)
          : [],
      }
    : baseDraft?.experimentVideo ?? {
        enabled: false,
        title: 'Video thực nghiệm',
        videoUrl: '',
        homeGuideSteps: [],
      };

  const rawMindmap =
    raw.mindmap && typeof raw.mindmap === 'object'
      ? (raw.mindmap as Record<string, unknown>)
      : null;
  let branches = rawMindmap
    ? parseMindmapBranches(rawMindmap.branches)
    : baseDraft?.mindmap.branches ?? [];

  // If JSON provided keyPoints but omitted mindmap branches, automatically build a clean mindmap branch from keyPoints
  if (branches.length === 0 && parsedKeyPoints.length > 0 && !rawMindmap?.imageUrl) {
    branches = [
      {
        id: generateId('br'),
        title: '1. Kiến thức trọng tâm',
        tone: 'sky',
        children: parsedKeyPoints.map((kp) => ({
          id: generateId('lf'),
          label: kp.title,
          note: kp.content,
        })),
      },
    ];
  }

  const mindmap = {
    rootTitle:
      String(rawMindmap?.rootTitle ?? baseDraft?.mindmap.rootTitle ?? title).trim() || title,
    rootSubtitle: String(rawMindmap?.rootSubtitle ?? baseDraft?.mindmap.rootSubtitle ?? '').trim(),
    imageUrl: String(rawMindmap?.imageUrl ?? baseDraft?.mindmap.imageUrl ?? '').trim(),
    imageCaption: String(rawMindmap?.imageCaption ?? baseDraft?.mindmap.imageCaption ?? '').trim(),
    branches,
  };

  const explicitFlashcards =
    raw.flashcards !== undefined ? parseFlashcards(raw.flashcards) : baseDraft?.flashcards ?? [];

  const draft: LessonDraft = {
    title,
    subject,
    grade,
    summary,
    coverImage,
    keyPoints: parsedKeyPoints,
    virtualLab,
    experimentVideo,
    mindmap,
    flashcards: explicitFlashcards,
  };

  // Auto-generate flashcards if none provided in JSON
  if (draft.flashcards.length === 0) {
    draft.flashcards = generateFlashcardsFromLesson(draft);
  }

  return draft;
}

/**
 * Parse a JSON string containing either a single Lesson object, an array of Lessons,
 * or `{ "lessons": [...] }`.
 */
export function parseLessonJson(rawText: string, baseDraft?: LessonDraft): ParsedLessonJsonResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, lessons: [], error: 'Vui lòng dán nội dung JSON hoặc chọn tệp .json.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      lessons: [],
      error: 'Cú pháp JSON chưa hợp lệ. Hãy kiểm tra dấu ngoặc nhọn {}, dấu ngoặc kép "" hoặc dấu phẩy.',
    };
  }

  let rawItems: unknown[] = [];
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.lessons)) {
      rawItems = obj.lessons;
    } else {
      rawItems = [obj];
    }
  } else {
    return { ok: false, lessons: [], error: 'JSON phải là một đối tượng bài học {...} hoặc danh sách [...].' };
  }

  const lessons: LessonDraft[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const normalized = normalizeSingleLesson(item as Record<string, unknown>, baseDraft);
    if (normalized) {
      lessons.push(normalized);
    }
  }

  if (lessons.length === 0) {
    return {
      ok: false,
      lessons: [],
      error: 'Không tìm thấy bài học hợp lệ (mỗi bài học cần có ít nhất trường "title").',
    };
  }

  return { ok: true, lessons };
}

export function serializeLessonToJson(draft: LessonDraft): string {
  const cleanPayload = {
    title: draft.title,
    subject: draft.subject,
    grade: draft.grade,
    summary: draft.summary,
    keyPoints: (draft.keyPoints || []).map((kp) => ({
      title: kp.title,
      content: kp.content,
      tone: kp.tone,
    })),
    virtualLab: draft.virtualLab,
    experimentVideo: {
      ...draft.experimentVideo,
      homeGuideSteps: draft.experimentVideo.homeGuideSteps.filter((s) => s.trim()),
    },
    mindmap: {
      rootTitle: draft.mindmap.rootTitle || draft.title,
      rootSubtitle: draft.mindmap.rootSubtitle || '',
      branches: draft.mindmap.branches.map((b) => ({
        title: b.title,
        tone: b.tone,
        children: b.children.map((c) => ({
          label: c.label,
          note: c.note || '',
        })),
      })),
    },
    flashcards: draft.flashcards.map((f) => ({
      front: f.front,
      back: f.back,
    })),
  };

  return JSON.stringify(cleanPayload, null, 2);
}

export const SAMPLE_LESSON_JSON = JSON.stringify(
  {
    title: 'Định luật bảo toàn khối lượng và Phương trình hóa học',
    subject: 'matter',
    grade: 8,
    summary:
      'Tìm hiểu ==Định luật bảo toàn khối lượng==, cách lập **phương trình hóa học** và vận dụng công thức tính số mol $n = \\frac{m}{M}$.',
    keyPoints: [
      {
        title: 'Định luật bảo toàn khối lượng',
        tone: 'important',
        content:
          'Trong một **phản ứng hóa học**, ==tổng khối lượng của các chất sản phẩm bằng tổng khối lượng của các chất tham gia phản ứng==: $m_A + m_B = m_C + m_D$.',
      },
      {
        title: 'Các bước lập phương trình hóa học',
        tone: 'concept',
        content:
          '1. Viết **sơ đồ phản ứng** gồm công thức hóa học của chất tham gia và sản phẩm.\n2. !!Cân bằng số nguyên tử!! của mỗi nguyên tố bằng cách đặt hệ số thích hợp.\n3. Viết thành phương trình hóa học hoàn chỉnh.',
      },
      {
        title: 'Công thức tính mol cần nhớ',
        tone: 'formula',
        content:
          'Số mol theo khối lượng: **$n = \\frac{m}{M}$** · Số mol chất khí ở đkc (25°C, 1 bar): **$n = \\frac{V}{24{,}79}$**.',
      },
      {
        title: 'Ví dụ minh họa',
        tone: 'example',
        content:
          'Phản ứng giữa kẽm và hydrochloric acid: $Zn + 2HCl \\rightarrow ZnCl_2 + H_2\\uparrow$ (có ++bọt khí không màu++ thoát ra).',
      },
    ],
    mindmap: {
      rootTitle: 'Định luật BTKL & PTHH',
      branches: [
        {
          title: '1. Định luật bảo toàn khối lượng',
          tone: 'teal',
          children: [
            {
              label: 'Nội dung',
              note: '==Tổng khối lượng chất tham gia = Tổng khối lượng sản phẩm==',
            },
            {
              label: 'Biểu thức',
              note: '$m_A + m_B = m_C + m_D$',
            },
          ],
        },
        {
          title: '2. Phương trình hóa học',
          tone: 'sky',
          children: [
            {
              label: 'Ví dụ nhiệt phân',
              note: '$\\text{CaCO}_3 \\xrightarrow{t^\\circ} \\text{CaO} + \\text{CO}_2\\uparrow$',
            },
            {
              label: 'Lưu ý cân bằng',
              note: '!!Không thay đổi chỉ số!! trong công thức hóa học.',
            },
          ],
        },
      ],
    },
  },
  null,
  2
);
