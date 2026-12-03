import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  ExternalLink,
  FlaskConical,
  GitBranch,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Sigma,
  Sparkles,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Lesson, LessonKeyPointTone, SUBJECT_META } from '../../types';
import { parseVideoEmbedUrl } from '../../utils/media';
import { FormulaText } from '../common/FormulaText';
import { SubjectIcon } from '../common/SubjectIcon';
import { FlashcardDeck } from '../shared/FlashcardDeck';
import { MindmapViewer } from '../shared/MindmapViewer';

interface StudentLessonDetailProps {
  lesson: Lesson;
  isTeacherPreview?: boolean;
  onBack: () => void;
  onGoToAssignment?: (assignmentId: string) => void;
}

type LessonTab = 'keypoints' | 'explore' | 'mindmap' | 'flashcards';

const KEY_POINT_CARD_STYLES: Record<
  LessonKeyPointTone,
  {
    label: string;
    cardClass: string;
    headerClass: string;
    titleClass: string;
    icon: typeof Lightbulb;
  }
> = {
  important: {
    label: 'Ghi nhớ trọng tâm',
    cardClass: 'border-amber-200 border-l-4 border-l-amber-500 bg-white',
    headerClass: 'bg-amber-50/75 text-amber-900',
    titleClass: 'text-amber-950',
    icon: Lightbulb,
  },
  concept: {
    label: 'Khái niệm · Định nghĩa',
    cardClass: 'border-sky-200 border-l-4 border-l-sky-600 bg-white',
    headerClass: 'bg-sky-50/75 text-sky-900',
    titleClass: 'text-sky-950',
    icon: BookOpen,
  },
  formula: {
    label: 'Công thức · PTHH',
    cardClass: 'border-indigo-200 border-l-4 border-l-indigo-600 bg-white',
    headerClass: 'bg-indigo-50/75 text-indigo-900',
    titleClass: 'text-indigo-950',
    icon: Sigma,
  },
  example: {
    label: 'Ví dụ minh họa',
    cardClass: 'border-emerald-200 border-l-4 border-l-emerald-600 bg-white',
    headerClass: 'bg-emerald-50/75 text-emerald-900',
    titleClass: 'text-emerald-950',
    icon: FlaskConical,
  },
};

export function StudentLessonDetail({
  lesson,
  isTeacherPreview = false,
  onBack,
  onGoToAssignment,
}: StudentLessonDetailProps) {
  const { data, currentUser, setFlashcardStatus, resetLessonFlashcards } = useApp();
  const keyPoints = lesson.keyPoints || [];
  const hasKeyPoints = keyPoints.length > 0;
  const hasExploreTab = lesson.virtualLab.enabled || lesson.experimentVideo.enabled;

  const defaultTab: LessonTab = hasKeyPoints
    ? 'keypoints'
    : hasExploreTab
      ? 'explore'
      : 'mindmap';

  const [activeTab, setActiveTab] = useState<LessonTab>(defaultTab);
  const [expandedPhet, setExpandedPhet] = useState(false);

  useEffect(() => {
    setActiveTab(defaultTab);
    setExpandedPhet(false);
  }, [lesson.id, defaultTab]);

  const progressKey = currentUser ? `${currentUser.id}::${lesson.id}` : '';
  const cardProgress = progressKey ? data.flashcardProgress[progressKey] || {} : {};
  const linkedAssignments = data.assignments.filter((a) => a.lessonId === lesson.id);

  const subj = SUBJECT_META[lesson.subject];
  const parsedVideo = parseVideoEmbedUrl(lesson.experimentVideo.videoUrl);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại</span>
          </button>

          {!isTeacherPreview && linkedAssignments.length > 0 && onGoToAssignment && (
            <button
              type="button"
              onClick={() => onGoToAssignment(linkedAssignments[0].id)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Làm bài tập</span>
            </button>
          )}
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className={`inline-flex items-center gap-1 font-semibold ${subj.accentText}`}>
              <SubjectIcon subject={lesson.subject} />
              {subj.label}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono font-medium text-slate-600">Lớp {lesson.grade}</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            <FormulaText text={lesson.title} />
          </h1>
          {lesson.summary && (
            <div className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              <FormulaText text={lesson.summary} block />
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {hasKeyPoints && (
          <button
            type="button"
            onClick={() => setActiveTab('keypoints')}
            className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:flex-none ${
              activeTab === 'keypoints'
                ? 'bg-sky-600 text-white shadow-xs shadow-sky-600/20'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Lightbulb className="h-4 w-4 shrink-0" />
            <span>Kiến thức trọng tâm</span>
          </button>
        )}

        {hasExploreTab && (
          <button
            type="button"
            onClick={() => setActiveTab('explore')}
            className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:flex-none ${
              activeTab === 'explore'
                ? 'bg-sky-600 text-white shadow-xs shadow-sky-600/20'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>Khám phá trực quan</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('mindmap')}
          className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:flex-none ${
            activeTab === 'mindmap'
              ? 'bg-sky-600 text-white shadow-xs shadow-sky-600/20'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <GitBranch className="h-4 w-4 shrink-0" />
          <span>Sơ đồ tư duy</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('flashcards')}
          className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:flex-none ${
            activeTab === 'flashcards'
              ? 'bg-sky-600 text-white shadow-xs shadow-sky-600/20'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <Layers className="h-4 w-4 shrink-0" />
          <span>Flashcard</span>
        </button>
      </div>

      {/* TAB 0: KEY POINTS VISUAL STUDY SHEET */}
      {activeTab === 'keypoints' && hasKeyPoints && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {keyPoints.map((kp, idx) => {
            const style = KEY_POINT_CARD_STYLES[kp.tone] || KEY_POINT_CARD_STYLES.important;
            const Icon = style.icon;
            return (
              <article
                key={kp.id}
                className={`overflow-hidden rounded-2xl border shadow-xs ${style.cardClass}`}
              >
                <div
                  className={`flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 ${style.headerClass}`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold">{style.label}</span>
                  </div>
                  <span className="font-mono text-[11px] font-semibold opacity-70 tabular-nums">
                    #{String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className={`text-base font-bold leading-snug ${style.titleClass}`}>
                    <FormulaText text={kp.title} />
                  </h3>
                  {kp.content && (
                    <div className="mt-2.5 text-sm leading-7 text-slate-700">
                      <FormulaText text={kp.content} block />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 1 */}
      {activeTab === 'explore' && hasExploreTab && (
        <div className="space-y-6">
          {lesson.virtualLab.enabled && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <FlaskConical className="h-5 w-5 text-sky-600" />
                  <h2 className="text-base font-bold text-slate-900">
                    {lesson.virtualLab.title || 'Thí nghiệm ảo'}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedPhet((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {expandedPhet ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5" />
                        <span>Thu gọn</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Mở rộng</span>
                      </>
                    )}
                  </button>
                  <a
                    href={lesson.virtualLab.embedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Mở tab mới</span>
                  </a>
                </div>
              </div>

              {lesson.virtualLab.instructions && (
                <div className="border-b border-slate-100 bg-sky-50/50 px-5 py-3 text-sm text-slate-700">
                  <FormulaText text={lesson.virtualLab.instructions} block />
                </div>
              )}

              <div className={`w-full bg-slate-900 ${expandedPhet ? 'h-[680px]' : 'h-[480px]'}`}>
                <iframe
                  src={lesson.virtualLab.embedUrl}
                  title={lesson.virtualLab.title}
                  className="h-full w-full border-0"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {lesson.experimentVideo.enabled && (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-3.5">
                <Video className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {lesson.experimentVideo.title || 'Video thực nghiệm'}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                    {parsedVideo.kind === 'video' ? (
                      <video src={parsedVideo.embedUrl} controls className="h-full w-full" />
                    ) : parsedVideo.kind !== 'invalid' ? (
                      <iframe
                        src={parsedVideo.embedUrl}
                        title={lesson.experimentVideo.title}
                        className="h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-6 text-sm text-slate-400">
                        Liên kết video chưa hợp lệ.
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
                  <h3 className="text-sm font-bold text-slate-900">Hướng dẫn thực hành</h3>
                  {lesson.experimentVideo.homeGuideSteps.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">Chưa có hướng dẫn kèm theo.</p>
                  ) : (
                    <ol className="mt-3 space-y-2.5">
                      {lesson.experimentVideo.homeGuideSteps.map((step, index) => (
                        <li key={index} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-600 font-mono text-[11px] font-bold text-white">
                            {index + 1}
                          </span>
                          <span className="leading-relaxed">
                            <FormulaText text={step} />
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2 */}
      {activeTab === 'mindmap' && <MindmapViewer mindmap={lesson.mindmap} />}

      {/* TAB 3 */}
      {activeTab === 'flashcards' && (
        <FlashcardDeck
          cards={lesson.flashcards}
          progress={cardProgress}
          onMarkStatus={(cardId, status) => setFlashcardStatus(lesson.id, cardId, status)}
          onResetProgress={() => resetLessonFlashcards(lesson.id)}
        />
      )}
    </div>
  );
}
