import {
  CheckCircle2,
  Code2,
  Download,
  FileJson,
  FileText,
  GitBranch,
  Layers,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { SUBJECT_META } from '../../types';
import { LessonDraft, SAMPLE_LESSON_JSON, parseLessonJson } from '../../utils/lessonJson';
import { SAMPLE_MARKDOWN_LESSON, parseMarkdownLesson } from '../../utils/markdownLesson';
import { FormulaText } from '../common/FormulaText';

interface LessonJsonModalProps {
  mode: 'import' | 'apply-draft';
  baseDraft?: LessonDraft;
  onConfirm: (lessons: LessonDraft[]) => void;
  onClose: () => void;
}

type ImportFormat = 'auto' | 'markdown' | 'json';

function detectFormat(raw: string): 'json' | 'markdown' {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Looks like JSON attempt -> show JSON syntax error rather than silently misparsing as markdown
      if (/^\s*[\{\[]\s*"/.test(trimmed)) return 'json';
    }
  }
  return 'markdown';
}

export function LessonJsonModal({
  mode,
  baseDraft,
  onConfirm,
  onClose,
}: LessonJsonModalProps) {
  const [format, setFormat] = useState<ImportFormat>('auto');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [submitError, setSubmitError] = useState('');

  const resolvedFormat = useMemo<'json' | 'markdown'>(() => {
    if (format === 'json' || format === 'markdown') return format;
    return detectFormat(rawText);
  }, [format, rawText]);

  const liveResult = useMemo(() => {
    if (!rawText.trim()) return null;
    if (resolvedFormat === 'json') {
      return parseLessonJson(rawText, mode === 'apply-draft' ? baseDraft : undefined);
    }
    return parseMarkdownLesson(rawText, mode === 'apply-draft' ? baseDraft : undefined);
  }, [rawText, resolvedFormat, mode, baseDraft]);

  const handleUploadFile = async (file: File | undefined) => {
    if (!file) return;
    setSubmitError('');
    try {
      const text = await file.text();
      setRawText(text);
      setFileName(file.name);
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        setFormat('json');
      } else if (lower.endsWith('.md') || lower.endsWith('.markdown') || lower.endsWith('.tex') || lower.endsWith('.txt')) {
        setFormat('markdown');
      } else {
        setFormat('auto');
      }
    } catch {
      setSubmitError('Không thể đọc tệp vừa chọn.');
    }
  };

  const handleDownloadSample = () => {
    const isJson = resolvedFormat === 'json';
    const content = isJson ? SAMPLE_LESSON_JSON : SAMPLE_MARKDOWN_LESSON;
    const blob = new Blob([content], {
      type: isJson ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isJson ? 'mau_bai_hoc_SSCI.json' : 'mau_bai_hoc_SSCI.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const result =
      resolvedFormat === 'json'
        ? parseLessonJson(rawText, mode === 'apply-draft' ? baseDraft : undefined)
        : parseMarkdownLesson(rawText, mode === 'apply-draft' ? baseDraft : undefined);

    if (!result.ok || result.lessons.length === 0) {
      setSubmitError(result.error || 'Nội dung chưa hợp lệ.');
      return;
    }
    onConfirm(mode === 'apply-draft' ? [result.lessons[0]] : result.lessons);
  };

  const errorText = submitError || (liveResult && !liveResult.ok ? liveResult.error : '');
  const validLessons = liveResult?.ok ? liveResult.lessons : [];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              {resolvedFormat === 'json' ? (
                <FileJson className="h-5 w-5" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </div>
            <h3 className="text-base font-bold text-slate-900">
              {mode === 'import'
                ? 'Nhập bài học (Markdown · LaTeX · JSON)'
                : 'Chèn nội dung (Markdown · LaTeX · JSON)'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Format Selector Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-6 py-2.5">
          <div className="inline-flex items-center rounded-xl bg-white p-0.5 ring-1 ring-slate-200">
            {(
              [
                { id: 'auto', label: 'Tự nhận biết' },
                { id: 'markdown', label: 'Markdown & LaTeX' },
                { id: 'json', label: 'JSON' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setFormat(opt.id);
                  setSubmitError('');
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  format === opt.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {rawText.trim() && (
            <span className="font-mono text-[11px] font-semibold text-sky-700">
              Đang nhận diện: {resolvedFormat === 'json' ? 'JSON' : 'Markdown + LaTeX'}
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>{fileName ? `Tệp: ${fileName}` : 'Tải tệp .md / .tex / .json'}</span>
                <input
                  type="file"
                  accept=".md,.markdown,.tex,.txt,.json,application/json,text/markdown,text/plain"
                  className="hidden"
                  onChange={(e) => handleUploadFile(e.target.files?.[0])}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setFormat('markdown');
                  setRawText(SAMPLE_MARKDOWN_LESSON);
                  setFileName('');
                  setSubmitError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 transition-colors hover:bg-indigo-100"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Mẫu Markdown + LaTeX</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFormat('json');
                  setRawText(SAMPLE_LESSON_JSON);
                  setFileName('');
                  setSubmitError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>Mẫu JSON</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải tệp mẫu</span>
            </button>
          </div>

          {/* Input Textarea */}
          <div>
            <textarea
              rows={11}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setSubmitError('');
              }}
              spellCheck={false}
              placeholder={`Dán nội dung Markdown + LaTeX (# Tên bài, ## Mục trọng tâm, bảng, danh sách, $...$, $$...$$, \\(...\\), \\[...\\], \\ce{...}) hoặc mã JSON {...} tại đây...`}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Validation Error */}
          {errorText && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorText}
            </div>
          )}

          {/* Live Parsed Preview */}
          {validLessons.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/40">
              <div className="flex items-center justify-between border-b border-emerald-200/80 px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>
                    Nhận diện hợp lệ ({resolvedFormat === 'json' ? 'JSON' : 'Markdown · LaTeX'}) — sẵn sàng{' '}
                    {mode === 'import' ? `nhập ${validLessons.length} bài học` : 'chèn vào bài học'}
                  </span>
                </span>
              </div>
              <div className="max-h-56 divide-y divide-emerald-100 overflow-y-auto bg-white/85">
                {(mode === 'apply-draft' ? validLessons.slice(0, 1) : validLessons).map(
                  (lesson, idx) => (
                    <div key={idx} className="space-y-2 px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className={`font-semibold ${SUBJECT_META[lesson.subject].accentText}`}>
                          {SUBJECT_META[lesson.subject].shortLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">Lớp {lesson.grade}</span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        <FormulaText text={lesson.title} />
                      </p>
                      {lesson.summary && (
                        <div className="text-xs text-slate-600">
                          <FormulaText text={lesson.summary} block />
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                          <Sparkles className="h-3 w-3 text-amber-600" />
                          <span className="font-mono tabular-nums">{lesson.keyPoints?.length || 0}</span>{' '}
                          khối trọng tâm
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitBranch className="h-3 w-3 text-teal-600" />
                          <span className="font-mono tabular-nums">{lesson.mindmap.branches.length}</span>{' '}
                          nhánh sơ đồ
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3 w-3 text-sky-600" />
                          <span className="font-mono tabular-nums">{lesson.flashcards.length}</span> thẻ
                          Flashcard
                        </span>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={validLessons.length === 0}
            className="rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-45"
          >
            {mode === 'import'
              ? validLessons.length > 1
                ? `Nhập ${validLessons.length} bài học`
                : 'Nhập bài học'
              : 'Áp dụng vào bài học'}
          </button>
        </div>
      </form>
    </div>
  );
}
