import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileJson,
  FlaskConical,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Sigma,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { PHET_PRESETS } from '../../data/mockData';
import {
  FlashcardItem,
  GRADES,
  Grade,
  Lesson,
  LessonKeyPoint,
  LessonKeyPointTone,
  MindmapBranch,
  SUBJECT_META,
  SUBJECT_ORDER,
  Subject,
} from '../../types';
import { generateFlashcardsFromLesson } from '../../utils/flashcardGenerator';
import {
  TextFormatAction,
  insertFormulaAtSelection,
  wrapSelectionWithFormat,
} from '../../utils/formula';
import { serializeLessonToJson } from '../../utils/lessonJson';
import { generateId, parseVideoEmbedUrl, readFileAsDataUrl } from '../../utils/media';
import { FormulaPreviewBox } from '../common/FormulaText';
import { FormulaToolbar } from '../common/FormulaToolbar';
import { SafeImage } from '../common/SafeImage';
import { SubjectIcon } from '../common/SubjectIcon';
import { LessonJsonModal } from './LessonJsonModal';

interface LessonEditorModalProps {
  initialLesson: Lesson | null;
  onSave: (lessonData: Omit<Lesson, 'id' | 'updatedAt'>) => void;
  onClose: () => void;
}

type EditorStep = 'general' | 'optional' | 'mindmap' | 'flashcards';

type ActiveFieldTarget =
  | { kind: 'title' }
  | { kind: 'summary' }
  | { kind: 'keyPointTitle'; keyPointId: string }
  | { kind: 'keyPointContent'; keyPointId: string }
  | { kind: 'virtualLabInstructions' }
  | { kind: 'homeGuideStep'; index: number }
  | { kind: 'mindmapRoot' }
  | { kind: 'mindmapCaption' }
  | { kind: 'mindmapBranch'; branchId: string }
  | { kind: 'mindmapLeafLabel'; branchId: string; leafId: string }
  | { kind: 'mindmapLeafNote'; branchId: string; leafId: string }
  | { kind: 'flashcardFront'; cardId: string }
  | { kind: 'flashcardBack'; cardId: string };

const KEY_POINT_TONE_META: Record<
  LessonKeyPointTone,
  { label: string; border: string; bg: string; badge: string }
> = {
  important: {
    label: 'Ghi nhớ trọng tâm',
    border: 'border-amber-200',
    bg: 'bg-amber-50/40',
    badge: 'text-amber-800',
  },
  concept: {
    label: 'Khái niệm · Định nghĩa',
    border: 'border-sky-200',
    bg: 'bg-sky-50/40',
    badge: 'text-sky-800',
  },
  formula: {
    label: 'Công thức · PTHH',
    border: 'border-indigo-200',
    bg: 'bg-indigo-50/40',
    badge: 'text-indigo-800',
  },
  example: {
    label: 'Ví dụ minh họa',
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/40',
    badge: 'text-emerald-800',
  },
};

function createEmptyLessonDraft(): Omit<Lesson, 'id' | 'updatedAt'> {
  return {
    title: '',
    subject: 'matter',
    grade: 8,
    summary: '',
    coverImage: '',
    keyPoints: [],
    virtualLab: {
      enabled: false,
      title: 'Thí nghiệm ảo',
      embedUrl: '',
      instructions: '',
    },
    experimentVideo: {
      enabled: false,
      title: 'Video thực nghiệm',
      videoUrl: '',
      homeGuideSteps: [''],
    },
    mindmap: {
      rootTitle: '',
      rootSubtitle: '',
      imageUrl: '',
      imageCaption: '',
      branches: [
        {
          id: generateId('br'),
          title: '1. Kiến thức trọng tâm',
          tone: 'sky',
          children: [{ id: generateId('lf'), label: '', note: '' }],
        },
      ],
    },
    flashcards: [],
  };
}

export function LessonEditorModal({
  initialLesson,
  onSave,
  onClose,
}: LessonEditorModalProps) {
  const [activeTab, setActiveTab] = useState<EditorStep>('general');
  const [error, setError] = useState('');
  const [formulaBarOpen, setFormulaBarOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [activeFieldLabel, setActiveFieldLabel] = useState('Mô tả ngắn');
  const activeTargetRef = useRef<{
    target: ActiveFieldTarget;
    element: HTMLInputElement | HTMLTextAreaElement;
  } | null>(null);
  // Auto-generate flashcards automatically as lesson content is entered (for new lessons or when toggled on)
  const [autoSyncFlashcards, setAutoSyncFlashcards] = useState<boolean>(!initialLesson);

  const [draft, setDraft] = useState<Omit<Lesson, 'id' | 'updatedAt'>>(() => {
    if (!initialLesson) return createEmptyLessonDraft();
    return {
      title: initialLesson.title,
      subject: initialLesson.subject,
      grade: initialLesson.grade,
      summary: initialLesson.summary,
      coverImage: initialLesson.coverImage || '',
      keyPoints: (initialLesson.keyPoints || []).map((kp) => ({ ...kp })),
      virtualLab: { ...initialLesson.virtualLab },
      experimentVideo: {
        ...initialLesson.experimentVideo,
        homeGuideSteps:
          initialLesson.experimentVideo.homeGuideSteps.length > 0
            ? [...initialLesson.experimentVideo.homeGuideSteps]
            : [''],
      },
      mindmap: {
        ...initialLesson.mindmap,
        branches: initialLesson.mindmap.branches.map((b) => ({
          ...b,
          children: b.children.map((c) => ({ ...c })),
        })),
      },
      flashcards: initialLesson.flashcards.map((f) => ({ ...f })),
    };
  });

  // Automatically regenerate flashcards whenever lesson content changes while autoSyncFlashcards is ON
  useEffect(() => {
    if (!autoSyncFlashcards) return;
    const generated = generateFlashcardsFromLesson(draft);
    setDraft((prev) => ({
      ...prev,
      flashcards: generated,
    }));
    // Depend only on content fields, not flashcards itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    autoSyncFlashcards,
    draft.title,
    draft.subject,
    draft.grade,
    draft.summary,
    draft.keyPoints,
    draft.virtualLab.enabled,
    draft.virtualLab.title,
    draft.virtualLab.instructions,
    draft.experimentVideo.enabled,
    draft.experimentVideo.title,
    draft.experimentVideo.homeGuideSteps,
    draft.mindmap.branches,
    draft.mindmap.imageCaption,
  ]);

  const bindField =
    (label: string, target: ActiveFieldTarget) =>
    (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      activeTargetRef.current = { target, element: e.currentTarget };
      setActiveFieldLabel(label);
    };

  const handleSwitchTab = (nextTab: EditorStep) => {
    setActiveTab(nextTab);
    activeTargetRef.current = null;
    if (nextTab === 'general') setActiveFieldLabel('Mô tả ngắn');
    else if (nextTab === 'optional') setActiveFieldLabel('Hướng dẫn thực hành');
    else if (nextTab === 'mindmap') setActiveFieldLabel('Từ khóa trung tâm');
    else setActiveFieldLabel('Thẻ Flashcard');
  };

  const getFieldValue = (
    current: Omit<Lesson, 'id' | 'updatedAt'>,
    target: ActiveFieldTarget
  ): string => {
    switch (target.kind) {
      case 'title':
        return current.title;
      case 'summary':
        return current.summary;
      case 'keyPointTitle':
        return (current.keyPoints || []).find((kp) => kp.id === target.keyPointId)?.title || '';
      case 'keyPointContent':
        return (current.keyPoints || []).find((kp) => kp.id === target.keyPointId)?.content || '';
      case 'virtualLabInstructions':
        return current.virtualLab.instructions;
      case 'homeGuideStep':
        return current.experimentVideo.homeGuideSteps[target.index] || '';
      case 'mindmapRoot':
        return current.mindmap.rootTitle;
      case 'mindmapCaption':
        return current.mindmap.imageCaption || '';
      case 'mindmapBranch':
        return current.mindmap.branches.find((b) => b.id === target.branchId)?.title || '';
      case 'mindmapLeafLabel':
        return (
          current.mindmap.branches
            .find((b) => b.id === target.branchId)
            ?.children.find((c) => c.id === target.leafId)?.label || ''
        );
      case 'mindmapLeafNote':
        return (
          current.mindmap.branches
            .find((b) => b.id === target.branchId)
            ?.children.find((c) => c.id === target.leafId)?.note || ''
        );
      case 'flashcardFront':
        return current.flashcards.find((c) => c.id === target.cardId)?.front || '';
      case 'flashcardBack':
        return current.flashcards.find((c) => c.id === target.cardId)?.back || '';
    }
  };

  const resolveActiveField = (): {
    target: ActiveFieldTarget;
    el: HTMLInputElement | HTMLTextAreaElement | null;
  } | null => {
    const active = activeTargetRef.current;
    const isConnected = Boolean(active?.element && active.element.isConnected);
    if (isConnected && active) {
      return { target: active.target, el: active.element };
    }
    if (activeTab === 'general') {
      setActiveFieldLabel('Mô tả ngắn');
      return { target: { kind: 'summary' }, el: null };
    }
    if (activeTab === 'optional') {
      if (draft.virtualLab.enabled) {
        setActiveFieldLabel('Hướng dẫn thao tác');
        return { target: { kind: 'virtualLabInstructions' }, el: null };
      }
      if (draft.experimentVideo.enabled) {
        setActiveFieldLabel('Bước thực hành 1');
        return { target: { kind: 'homeGuideStep', index: 0 }, el: null };
      }
      setActiveFieldLabel('Mô tả ngắn');
      return { target: { kind: 'summary' }, el: null };
    }
    if (activeTab === 'mindmap') {
      setActiveFieldLabel('Từ khóa trung tâm');
      return { target: { kind: 'mindmapRoot' }, el: null };
    }
    if (draft.flashcards.length > 0) {
      setActiveFieldLabel('Mặt trước thẻ #1');
      return { target: { kind: 'flashcardFront', cardId: draft.flashcards[0].id }, el: null };
    }
    return null;
  };

  const updateDraftField = (target: ActiveFieldTarget, nextValue: string) => {
    if (target.kind === 'flashcardFront' || target.kind === 'flashcardBack') {
      setAutoSyncFlashcards(false);
    }
    setDraft((prev) => {
      switch (target.kind) {
        case 'title':
          return { ...prev, title: nextValue };
        case 'summary':
          return { ...prev, summary: nextValue };
        case 'keyPointTitle':
          return {
            ...prev,
            keyPoints: (prev.keyPoints || []).map((kp) =>
              kp.id === target.keyPointId ? { ...kp, title: nextValue } : kp
            ),
          };
        case 'keyPointContent':
          return {
            ...prev,
            keyPoints: (prev.keyPoints || []).map((kp) =>
              kp.id === target.keyPointId ? { ...kp, content: nextValue } : kp
            ),
          };
        case 'virtualLabInstructions':
          return { ...prev, virtualLab: { ...prev.virtualLab, instructions: nextValue } };
        case 'homeGuideStep':
          return {
            ...prev,
            experimentVideo: {
              ...prev.experimentVideo,
              homeGuideSteps: prev.experimentVideo.homeGuideSteps.map((s, i) =>
                i === target.index ? nextValue : s
              ),
            },
          };
        case 'mindmapRoot':
          return { ...prev, mindmap: { ...prev.mindmap, rootTitle: nextValue } };
        case 'mindmapCaption':
          return { ...prev, mindmap: { ...prev.mindmap, imageCaption: nextValue } };
        case 'mindmapBranch':
          return {
            ...prev,
            mindmap: {
              ...prev.mindmap,
              branches: prev.mindmap.branches.map((b) =>
                b.id === target.branchId ? { ...b, title: nextValue } : b
              ),
            },
          };
        case 'mindmapLeafLabel':
          return {
            ...prev,
            mindmap: {
              ...prev.mindmap,
              branches: prev.mindmap.branches.map((b) =>
                b.id === target.branchId
                  ? {
                      ...b,
                      children: b.children.map((c) =>
                        c.id === target.leafId ? { ...c, label: nextValue } : c
                      ),
                    }
                  : b
              ),
            },
          };
        case 'mindmapLeafNote':
          return {
            ...prev,
            mindmap: {
              ...prev.mindmap,
              branches: prev.mindmap.branches.map((b) =>
                b.id === target.branchId
                  ? {
                      ...b,
                      children: b.children.map((c) =>
                        c.id === target.leafId ? { ...c, note: nextValue } : c
                      ),
                    }
                  : b
              ),
            },
          };
        case 'flashcardFront':
          return {
            ...prev,
            flashcards: prev.flashcards.map((c) =>
              c.id === target.cardId ? { ...c, front: nextValue } : c
            ),
          };
        case 'flashcardBack':
          return {
            ...prev,
            flashcards: prev.flashcards.map((c) =>
              c.id === target.cardId ? { ...c, back: nextValue } : c
            ),
          };
      }
    });
  };

  const handleInsertLatex = (latex: string, displayMode = false) => {
    const resolved = resolveActiveField();
    if (!resolved) return;

    const { target, el } = resolved;
    const currentValue = getFieldValue(draft, target);
    const selStart = el?.selectionStart ?? currentValue.length;
    const selEnd = el?.selectionEnd ?? currentValue.length;

    const { nextValue, nextCursor } = insertFormulaAtSelection(
      currentValue,
      selStart,
      selEnd,
      latex,
      displayMode
    );

    updateDraftField(target, nextValue);

    if (el) {
      window.requestAnimationFrame(() => {
        if (!el.isConnected) return;
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      });
    }
  };

  const handleApplyFormat = (action: TextFormatAction) => {
    const resolved = resolveActiveField();
    if (!resolved) return;

    const { target, el } = resolved;
    const currentValue = getFieldValue(draft, target);
    const selStart = el?.selectionStart ?? currentValue.length;
    const selEnd = el?.selectionEnd ?? currentValue.length;

    const { nextValue, nextSelStart, nextSelEnd } = wrapSelectionWithFormat(
      currentValue,
      selStart,
      selEnd,
      action.open,
      action.close,
      action.placeholder,
      action.isBlock
    );

    updateDraftField(target, nextValue);

    if (el) {
      window.requestAnimationFrame(() => {
        if (!el.isConnected) return;
        el.focus();
        el.setSelectionRange(nextSelStart, nextSelEnd);
      });
    }
  };

  // Key Points Handlers
  const addKeyPoint = (tone: LessonKeyPointTone = 'important') => {
    const newItem: LessonKeyPoint = {
      id: generateId('kp'),
      title: '',
      content: '',
      tone,
    };
    setDraft((prev) => ({
      ...prev,
      keyPoints: [...(prev.keyPoints || []), newItem],
    }));
  };

  const updateKeyPoint = (id: string, patch: Partial<LessonKeyPoint>) => {
    setDraft((prev) => ({
      ...prev,
      keyPoints: (prev.keyPoints || []).map((kp) => (kp.id === id ? { ...kp, ...patch } : kp)),
    }));
  };

  const removeKeyPoint = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      keyPoints: (prev.keyPoints || []).filter((kp) => kp.id !== id),
    }));
  };

  const handleCopyDraftJson = async () => {
    try {
      await navigator.clipboard.writeText(serializeLessonToJson(draft));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1500);
    } catch {
      setError('Không thể sao chép JSON vào bộ nhớ tạm.');
    }
  };

  const handleUploadImage = async (file: File | undefined, target: 'cover' | 'mindmap') => {
    if (!file) return;
    try {
      const { dataUrl } = await readFileAsDataUrl(file);
      if (target === 'cover') {
        setDraft((prev) => ({ ...prev, coverImage: dataUrl }));
      } else {
        setDraft((prev) => ({
          ...prev,
          mindmap: { ...prev.mindmap, imageUrl: dataUrl },
        }));
      }
    } catch {
      setError('Không thể đọc tệp ảnh.');
    }
  };

  // Mindmap Branch Handlers
  const addBranch = () => {
    const tones: MindmapBranch['tone'][] = ['sky', 'teal', 'emerald', 'amber'];
    const nextTone = tones[draft.mindmap.branches.length % tones.length];
    const newBranch: MindmapBranch = {
      id: generateId('br'),
      title: `${draft.mindmap.branches.length + 1}. Nhánh mới`,
      tone: nextTone,
      children: [{ id: generateId('lf'), label: '', note: '' }],
    };
    setDraft((prev) => ({
      ...prev,
      mindmap: { ...prev.mindmap, branches: [...prev.mindmap.branches, newBranch] },
    }));
  };

  const updateBranch = (branchId: string, patch: Partial<MindmapBranch>) => {
    setDraft((prev) => ({
      ...prev,
      mindmap: {
        ...prev.mindmap,
        branches: prev.mindmap.branches.map((b) => (b.id === branchId ? { ...b, ...patch } : b)),
      },
    }));
  };

  const removeBranch = (branchId: string) => {
    setDraft((prev) => ({
      ...prev,
      mindmap: {
        ...prev.mindmap,
        branches: prev.mindmap.branches.filter((b) => b.id !== branchId),
      },
    }));
  };

  const addLeaf = (branchId: string) => {
    setDraft((prev) => ({
      ...prev,
      mindmap: {
        ...prev.mindmap,
        branches: prev.mindmap.branches.map((b) =>
          b.id === branchId
            ? {
                ...b,
                children: [...b.children, { id: generateId('lf'), label: '', note: '' }],
              }
            : b
        ),
      },
    }));
  };

  const updateLeaf = (branchId: string, leafId: string, patch: { label?: string; note?: string }) => {
    setDraft((prev) => ({
      ...prev,
      mindmap: {
        ...prev.mindmap,
        branches: prev.mindmap.branches.map((b) =>
          b.id === branchId
            ? {
                ...b,
                children: b.children.map((c) => (c.id === leafId ? { ...c, ...patch } : c)),
              }
            : b
        ),
      },
    }));
  };

  const removeLeaf = (branchId: string, leafId: string) => {
    setDraft((prev) => ({
      ...prev,
      mindmap: {
        ...prev.mindmap,
        branches: prev.mindmap.branches.map((b) =>
          b.id === branchId
            ? { ...b, children: b.children.filter((c) => c.id !== leafId) }
            : b
        ),
      },
    }));
  };

  // Flashcards (manual edit automatically disables autoSync so custom edits are preserved)
  const addFlashcard = () => {
    setAutoSyncFlashcards(false);
    setDraft((prev) => ({
      ...prev,
      flashcards: [...prev.flashcards, { id: generateId('fc'), front: '', back: '' }],
    }));
  };

  const updateFlashcard = (id: string, patch: Partial<FlashcardItem>) => {
    setAutoSyncFlashcards(false);
    setDraft((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const removeFlashcard = (id: string) => {
    setAutoSyncFlashcards(false);
    setDraft((prev) => ({
      ...prev,
      flashcards: prev.flashcards.filter((f) => f.id !== id),
    }));
  };

  const moveFlashcard = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draft.flashcards.length) return;
    setAutoSyncFlashcards(false);
    setDraft((prev) => {
      const copy = [...prev.flashcards];
      [copy[index], copy[targetIndex]] = [copy[targetIndex], copy[index]];
      return { ...prev, flashcards: copy };
    });
  };

  const handleRegenerateFlashcards = () => {
    const generated = generateFlashcardsFromLesson(draft);
    setDraft((prev) => ({ ...prev, flashcards: generated }));
    setAutoSyncFlashcards(true);
  };

  // Home Guide Steps
  const addGuideStep = () => {
    setDraft((prev) => ({
      ...prev,
      experimentVideo: {
        ...prev.experimentVideo,
        homeGuideSteps: [...prev.experimentVideo.homeGuideSteps, ''],
      },
    }));
  };

  const updateGuideStep = (idx: number, value: string) => {
    setDraft((prev) => ({
      ...prev,
      experimentVideo: {
        ...prev.experimentVideo,
        homeGuideSteps: prev.experimentVideo.homeGuideSteps.map((s, i) => (i === idx ? value : s)),
      },
    }));
  };

  const removeGuideStep = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      experimentVideo: {
        ...prev.experimentVideo,
        homeGuideSteps: prev.experimentVideo.homeGuideSteps.filter((_, i) => i !== idx),
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!draft.title.trim()) {
      setActiveTab('general');
      setError('Vui lòng nhập tên bài học.');
      return;
    }

    if (draft.virtualLab.enabled && !draft.virtualLab.embedUrl.trim()) {
      setActiveTab('optional');
      setError('Vui lòng nhập link Thí nghiệm ảo hoặc tắt mục này.');
      return;
    }

    if (draft.experimentVideo.enabled && !draft.experimentVideo.videoUrl.trim()) {
      setActiveTab('optional');
      setError('Vui lòng nhập link Video hoặc tắt mục này.');
      return;
    }

    const cleanBranches = draft.mindmap.branches
      .filter((b) => b.title.trim())
      .map((b) => ({
        ...b,
        title: b.title.trim(),
        children: b.children
          .filter((c) => c.label.trim())
          .map((c) => ({ ...c, label: c.label.trim(), note: c.note?.trim() || '' })),
      }));

    if (cleanBranches.length === 0 && !draft.mindmap.imageUrl?.trim()) {
      setActiveTab('mindmap');
      setError('Sơ đồ tư duy cần ít nhất 1 nhánh từ khóa hoặc 1 ảnh tải lên.');
      return;
    }

    // Use existing valid cards, or auto-generate immediately from lesson content if none exist
    let validCards = draft.flashcards
      .filter((c) => c.front.trim() && c.back.trim())
      .map((c) => ({
        id: c.id,
        front: c.front.trim(),
        back: c.back.trim(),
      }));

    const cleanKeyPoints = (draft.keyPoints || [])
      .filter((kp) => kp.title.trim() || kp.content.trim())
      .map((kp) => ({
        ...kp,
        title: kp.title.trim() || 'Kiến thức trọng tâm',
        content: kp.content.trim(),
      }));

    if (validCards.length === 0) {
      validCards = generateFlashcardsFromLesson({
        ...draft,
        keyPoints: cleanKeyPoints,
        mindmap: { ...draft.mindmap, branches: cleanBranches },
      });
    }

    onSave({
      ...draft,
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      keyPoints: cleanKeyPoints,
      experimentVideo: {
        ...draft.experimentVideo,
        homeGuideSteps: draft.experimentVideo.homeGuideSteps.map((s) => s.trim()).filter(Boolean),
      },
      mindmap: {
        ...draft.mindmap,
        rootTitle: draft.mindmap.rootTitle.trim() || draft.title.trim(),
        rootSubtitle:
          draft.mindmap.rootSubtitle?.trim() ||
          `Lớp ${draft.grade} · ${SUBJECT_META[draft.subject].shortLabel}`,
        branches: cleanBranches,
      },
      flashcards: validCards,
    });
  };

  const parsedVideo = parseVideoEmbedUrl(draft.experimentVideo.videoUrl);

  const tabs: Array<{ id: EditorStep; label: string }> = [
    { id: 'general', label: '1. Thông tin' },
    { id: 'optional', label: '2. Thí nghiệm & Video' },
    { id: 'mindmap', label: '3. Sơ đồ tư duy' },
    { id: 'flashcards', label: `4. Flashcard (${draft.flashcards.length})` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSave}
        className="flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-3.5">
          <h2 className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            {initialLesson ? 'Chỉnh sửa bài học' : 'Tạo bài học mới'}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFormulaBarOpen((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                formulaBarOpen
                  ? 'border-sky-200 bg-sky-50 text-sky-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
              title="Mở thanh định dạng Markdown & công thức Toán/Hóa/LaTeX"
            >
              <Sigma className="h-3.5 w-3.5 text-sky-600" />
              <span>Công thức</span>
            </button>
            <button
              type="button"
              onClick={() => setJsonModalOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <FileJson className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Chèn MD / JSON</span>
            </button>
            <button
              type="button"
              onClick={handleCopyDraftJson}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700"
              title={copiedJson ? 'Đã sao chép JSON' : 'Sao chép JSON bài học'}
              aria-label="Sao chép JSON bài học"
            >
              {copiedJson ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clean Underline Step Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200/80 bg-white px-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchTab(tab.id)}
                className={`relative whitespace-nowrap px-3.5 py-3 text-xs font-semibold transition-colors ${
                  active ? 'text-sky-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-sky-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Formula & Rich Format Toolbar Dock */}
        {formulaBarOpen && (
          <FormulaToolbar
            activeFieldLabel={activeFieldLabel}
            onInsertLatex={handleInsertLatex}
            onApplyFormat={handleApplyFormat}
            onClose={() => setFormulaBarOpen(false)}
          />
        )}

        {error && (
          <div className="mx-6 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* TAB 1: GENERAL */}
          {activeTab === 'general' && (
            <div className="mx-auto max-w-3xl space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800">Tên bài học *</label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onFocus={bindField('Tên bài học', { kind: 'title' })}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Nhập tên bài học..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
                <FormulaPreviewBox value={draft.title} />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Chủ đề (GDPT 2018)
                </label>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SUBJECT_ORDER.map((subj: Subject) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setDraft({ ...draft, subject: subj })}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                        draft.subject === subj
                          ? 'border-sky-600 bg-sky-50 text-sky-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <SubjectIcon subject={subj} className="h-4 w-4 shrink-0" />
                      <span>{SUBJECT_META[subj].label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">Khối lớp</label>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {GRADES.map((g: Grade) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setDraft({ ...draft, grade: g })}
                      className={`rounded-xl border px-3 py-2 font-mono text-xs font-semibold transition-colors ${
                        draft.grade === g
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Lớp {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">Mô tả ngắn</label>
                <textarea
                  rows={3}
                  value={draft.summary}
                  onFocus={bindField('Mô tả ngắn', { kind: 'summary' })}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  placeholder="Tóm tắt nội dung bài học (chèn công thức Toán · Hóa ở thanh phía trên)..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
                <FormulaPreviewBox value={draft.summary} />
              </div>

              {/* Structured Highlighted Key Points Blocks */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600" />
                    <span className="text-sm font-bold text-slate-900">
                      Khối kiến thức trọng tâm ({(draft.keyPoints || []).length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => addKeyPoint('important')}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm khối trọng tâm</span>
                  </button>
                </div>

                {(draft.keyPoints || []).length > 0 && (
                  <div className="mt-3 space-y-3">
                    {(draft.keyPoints || []).map((kp, idx) => {
                      const toneStyle = KEY_POINT_TONE_META[kp.tone] || KEY_POINT_TONE_META.important;
                      return (
                        <div
                          key={kp.id}
                          className={`rounded-xl border ${toneStyle.border} ${toneStyle.bg} p-3.5`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={kp.title}
                              onFocus={bindField(`Tiêu đề trọng tâm #${idx + 1}`, {
                                kind: 'keyPointTitle',
                                keyPointId: kp.id,
                              })}
                              onChange={(e) => updateKeyPoint(kp.id, { title: e.target.value })}
                              placeholder="Tiêu đề mục trọng tâm (vd: Định luật Ohm)..."
                              className="min-w-[180px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
                            />
                            <select
                              value={kp.tone}
                              onChange={(e) =>
                                updateKeyPoint(kp.id, {
                                  tone: e.target.value as LessonKeyPointTone,
                                })
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                            >
                              <option value="important">Ghi nhớ trọng tâm</option>
                              <option value="concept">Khái niệm · Định nghĩa</option>
                              <option value="formula">Công thức · PTHH</option>
                              <option value="example">Ví dụ minh họa</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => removeKeyPoint(kp.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label="Xóa khối trọng tâm"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <textarea
                            rows={2}
                            value={kp.content}
                            onFocus={bindField(`Nội dung trọng tâm #${idx + 1}`, {
                              kind: 'keyPointContent',
                              keyPointId: kp.id,
                            })}
                            onChange={(e) => updateKeyPoint(kp.id, { content: e.target.value })}
                            placeholder="Nhập nội dung... Dùng nút Đậm, Highlight, Trọng tâm hoặc Công thức ở thanh phía trên"
                            className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-sky-600 focus:outline-none"
                          />
                          <FormulaPreviewBox value={kp.content} className="bg-white/90" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">Ảnh bìa</label>
                <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="h-24 w-44 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <SafeImage
                      src={draft.coverImage}
                      alt="Ảnh bìa"
                      subject={draft.subject}
                      fallbackTitle={SUBJECT_META[draft.subject].shortLabel}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
                      <Upload className="h-4 w-4" />
                      <span>Chọn ảnh</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadImage(e.target.files?.[0], 'cover')}
                      />
                    </label>
                    {draft.coverImage && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, coverImage: '' })}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Gỡ ảnh
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: OPTIONAL MODULES */}
          {activeTab === 'optional' && (
            <div className="mx-auto max-w-4xl space-y-5">
              {/* Optional 1: Virtual Lab */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <FlaskConical className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Thí nghiệm ảo (PhET / Link nhúng)
                    </h3>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.virtualLab.enabled}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        virtualLab: { ...prev.virtualLab, enabled: !prev.virtualLab.enabled },
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      draft.virtualLab.enabled ? 'bg-sky-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        draft.virtualLab.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {draft.virtualLab.enabled && (
                  <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap gap-2">
                      {PHET_PRESETS.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              virtualLab: {
                                ...prev.virtualLab,
                                title: preset.title,
                                embedUrl: preset.url,
                                instructions: prev.virtualLab.instructions || preset.description,
                              },
                            }))
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                            draft.virtualLab.embedUrl === preset.url
                              ? 'border-sky-600 bg-sky-50 text-sky-800'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {preset.title}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Tiêu đề</label>
                        <input
                          type="text"
                          value={draft.virtualLab.title}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              virtualLab: { ...prev.virtualLab, title: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Link nhúng *
                        </label>
                        <input
                          type="url"
                          value={draft.virtualLab.embedUrl}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              virtualLab: { ...prev.virtualLab, embedUrl: e.target.value },
                            }))
                          }
                          placeholder="https://phet.colorado.edu/..."
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-sky-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Hướng dẫn thao tác
                      </label>
                      <textarea
                        rows={2}
                        value={draft.virtualLab.instructions}
                        onFocus={bindField('Hướng dẫn thao tác', { kind: 'virtualLabInstructions' })}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            virtualLab: { ...prev.virtualLab, instructions: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                      />
                      <FormulaPreviewBox value={draft.virtualLab.instructions} />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional 2: Experiment Video */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Video className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Video thực nghiệm &amp; Thực hành tại nhà
                    </h3>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.experimentVideo.enabled}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        experimentVideo: {
                          ...prev.experimentVideo,
                          enabled: !prev.experimentVideo.enabled,
                        },
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                      draft.experimentVideo.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                        draft.experimentVideo.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {draft.experimentVideo.enabled && (
                  <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Tiêu đề</label>
                        <input
                          type="text"
                          value={draft.experimentVideo.title}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              experimentVideo: { ...prev.experimentVideo, title: e.target.value },
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Link YouTube / Video *
                        </label>
                        <input
                          type="url"
                          value={draft.experimentVideo.videoUrl}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              experimentVideo: {
                                ...prev.experimentVideo,
                                videoUrl: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://www.youtube.com/watch?v=..."
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-sky-600 focus:outline-none"
                        />
                        {draft.experimentVideo.videoUrl.trim() && (
                          <p className="mt-1 text-[11px] text-emerald-700">
                            {parsedVideo.kind !== 'invalid'
                              ? 'Liên kết hợp lệ.'
                              : 'Liên kết chưa đúng định dạng.'}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-slate-700">
                          Các bước thực hành tại nhà
                        </label>
                        <button
                          type="button"
                          onClick={addGuideStep}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Thêm bước</span>
                        </button>
                      </div>
                      <div className="mt-2 space-y-2">
                        {draft.experimentVideo.homeGuideSteps.map((step, idx) => (
                          <div key={idx} className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-50 font-mono text-xs font-semibold text-emerald-700">
                                {idx + 1}
                              </span>
                              <input
                                type="text"
                                value={step}
                                onFocus={bindField(`Bước thực hành ${idx + 1}`, {
                                  kind: 'homeGuideStep',
                                  index: idx,
                                })}
                                onChange={(e) => updateGuideStep(idx, e.target.value)}
                                placeholder={`Bước ${idx + 1}...`}
                                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => removeGuideStep(idx)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                aria-label="Xóa bước"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <FormulaPreviewBox value={step} className="ml-8" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: MINDMAP */}
          {activeTab === 'mindmap' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ImageIcon className="h-4 w-4 text-sky-600" />
                  <span>Ảnh Sơ đồ tư duy</span>
                </div>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="h-28 w-48 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    {draft.mindmap.imageUrl ? (
                      <SafeImage
                        src={draft.mindmap.imageUrl}
                        alt="Ảnh sơ đồ tư duy"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        Chưa có ảnh
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Tải ảnh lên</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadImage(e.target.files?.[0], 'mindmap')}
                        />
                      </label>
                      {draft.mindmap.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              mindmap: { ...prev.mindmap, imageUrl: '', imageCaption: '' },
                            }))
                          }
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={draft.mindmap.imageCaption || ''}
                      onFocus={bindField('Chú thích ảnh', { kind: 'mindmapCaption' })}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          mindmap: { ...prev.mindmap, imageCaption: e.target.value },
                        }))
                      }
                      placeholder="Chú thích ảnh..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-sky-600 focus:outline-none"
                    />
                    <FormulaPreviewBox value={draft.mindmap.imageCaption || ''} />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900">Sơ đồ nhánh từ khóa</h3>
                  </div>
                  <button
                    type="button"
                    onClick={addBranch}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm nhánh</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Từ khóa trung tâm
                  </label>
                  <input
                    type="text"
                    value={draft.mindmap.rootTitle}
                    onFocus={bindField('Từ khóa trung tâm', { kind: 'mindmapRoot' })}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        mindmap: { ...prev.mindmap, rootTitle: e.target.value },
                      }))
                    }
                    placeholder="Mặc định theo tên bài học"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                  <FormulaPreviewBox value={draft.mindmap.rootTitle} />
                </div>

                <div className="space-y-3">
                  {draft.mindmap.branches.map((branch, branchIdx) => (
                    <div
                      key={branch.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={branch.title}
                          onFocus={bindField(`Nhánh ${branchIdx + 1}`, {
                            kind: 'mindmapBranch',
                            branchId: branch.id,
                          })}
                          onChange={(e) => updateBranch(branch.id, { title: e.target.value })}
                          placeholder="Tên nhánh chính..."
                          className="min-w-[180px] flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold focus:border-sky-600 focus:outline-none"
                        />
                        <select
                          value={branch.tone}
                          onChange={(e) =>
                            updateBranch(branch.id, {
                              tone: e.target.value as MindmapBranch['tone'],
                            })
                          }
                          className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                        >
                          <option value="sky">Xanh dương</option>
                          <option value="teal">Xanh ngọc</option>
                          <option value="emerald">Xanh lá</option>
                          <option value="amber">Hổ phách</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => addLeaf(branch.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Ý con</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBranch(branch.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Xóa nhánh"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <FormulaPreviewBox value={branch.title} />

                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {branch.children.map((leaf) => (
                          <div key={leaf.id} className="space-y-1">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
                              <input
                                type="text"
                                value={leaf.label}
                                onFocus={bindField('Từ khóa nhánh con', {
                                  kind: 'mindmapLeafLabel',
                                  branchId: branch.id,
                                  leafId: leaf.id,
                                })}
                                onChange={(e) =>
                                  updateLeaf(branch.id, leaf.id, { label: e.target.value })
                                }
                                placeholder="Từ khóa..."
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium focus:border-sky-600 focus:outline-none sm:col-span-4"
                              />
                              <input
                                type="text"
                                value={leaf.note || ''}
                                onFocus={bindField('Nội dung nhánh con', {
                                  kind: 'mindmapLeafNote',
                                  branchId: branch.id,
                                  leafId: leaf.id,
                                })}
                                onChange={(e) =>
                                  updateLeaf(branch.id, leaf.id, { note: e.target.value })
                                }
                                placeholder="Nội dung ngắn / công thức..."
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 focus:border-sky-600 focus:outline-none sm:col-span-7"
                              />
                              <div className="flex justify-end sm:col-span-1">
                                <button
                                  type="button"
                                  onClick={() => removeLeaf(branch.id, leaf.id)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                  aria-label="Xóa ý con"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <FormulaPreviewBox
                              value={[leaf.label, leaf.note].filter(Boolean).join(': ')}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AUTO-GENERATED & EDITABLE FLASHCARDS */}
          {activeTab === 'flashcards' && (
            <div className="mx-auto max-w-4xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  <span className="text-xs font-semibold text-slate-800">
                    {autoSyncFlashcards
                      ? 'Đang tự động tạo từ dữ liệu bài học'
                      : 'Chế độ tùy chỉnh thủ công'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRegenerateFlashcards}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Tạo tự động từ bài học</span>
                  </button>
                  <button
                    type="button"
                    onClick={addFlashcard}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Thêm thẻ</span>
                  </button>
                </div>
              </div>

              {draft.flashcards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                  <Layers className="mx-auto h-9 w-9 text-slate-300" />
                  <p className="mt-2.5 text-sm font-semibold text-slate-800">
                    Thẻ Flashcard sẽ tự hình thành khi bạn nhập tên bài, mô tả hoặc Sơ đồ tư duy
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {draft.flashcards.map((card, index) => (
                    <div
                      key={card.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          #{index + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveFlashcard(index, -1)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={index === draft.flashcards.length - 1}
                            onClick={() => moveFlashcard(index, 1)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFlashcard(card.id)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-sky-800">
                            Mặt trước (Câu hỏi)
                          </label>
                          <textarea
                            rows={2}
                            value={card.front}
                            onFocus={bindField(`Mặt trước thẻ #${index + 1}`, {
                              kind: 'flashcardFront',
                              cardId: card.id,
                            })}
                            onChange={(e) => updateFlashcard(card.id, { front: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                          />
                          <FormulaPreviewBox value={card.front} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-emerald-800">
                            Mặt sau (Đáp án)
                          </label>
                          <textarea
                            rows={2}
                            value={card.back}
                            onFocus={bindField(`Mặt sau thẻ #${index + 1}`, {
                              kind: 'flashcardBack',
                              cardId: card.id,
                            })}
                            onChange={(e) => updateFlashcard(card.id, { back: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                          />
                          <FormulaPreviewBox value={card.back} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 bg-white px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-xs shadow-sky-600/20 transition-all hover:bg-sky-700"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Lưu bài học</span>
          </button>
        </div>
      </form>

      {jsonModalOpen && (
        <LessonJsonModal
          mode="apply-draft"
          baseDraft={draft}
          onClose={() => setJsonModalOpen(false)}
          onConfirm={(lessons) => {
            const applied = lessons[0];
            if (applied) {
              setDraft({
                ...applied,
                experimentVideo: {
                  ...applied.experimentVideo,
                  homeGuideSteps:
                    applied.experimentVideo.homeGuideSteps.length > 0
                      ? applied.experimentVideo.homeGuideSteps
                      : [''],
                },
              });
              setAutoSyncFlashcards(false);
              setError('');
            }
            setJsonModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
