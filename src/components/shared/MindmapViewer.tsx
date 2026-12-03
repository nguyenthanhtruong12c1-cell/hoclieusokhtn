import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GitBranch,
  Image as ImageIcon,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { MindmapBranch, MindmapData } from '../../types';
import { FormulaText } from '../common/FormulaText';
import { SafeImage } from '../common/SafeImage';

interface MindmapViewerProps {
  mindmap: MindmapData;
}

const BRANCH_TONE_STYLES: Record<
  MindmapBranch['tone'],
  { headerBg: string; headerText: string; border: string; dot: string }
> = {
  sky: {
    headerBg: 'bg-sky-50',
    headerText: 'text-sky-900',
    border: 'border-sky-200',
    dot: 'bg-sky-600',
  },
  teal: {
    headerBg: 'bg-teal-50',
    headerText: 'text-teal-900',
    border: 'border-teal-200',
    dot: 'bg-teal-600',
  },
  emerald: {
    headerBg: 'bg-emerald-50',
    headerText: 'text-emerald-900',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
  },
  amber: {
    headerBg: 'bg-amber-50',
    headerText: 'text-amber-900',
    border: 'border-amber-200',
    dot: 'bg-amber-600',
  },
};

export function MindmapViewer({ mindmap }: MindmapViewerProps) {
  const hasImage = Boolean(mindmap.imageUrl && mindmap.imageUrl.trim().length > 0);
  const hasBranches = mindmap.branches.length > 0;

  const [viewMode, setViewMode] = useState<'tree' | 'image'>(hasBranches ? 'tree' : 'image');
  const [zoom, setZoom] = useState(1);
  const [selfTestMode, setSelfTestMode] = useState(false);
  const [revealedLeafIds, setRevealedLeafIds] = useState<Record<string, boolean>>({});
  const [collapsedBranchIds, setCollapsedBranchIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setZoom(1);
    setSelfTestMode(false);
    setRevealedLeafIds({});
    setCollapsedBranchIds({});
    if (!hasBranches && hasImage) {
      setViewMode('image');
    } else if (hasBranches && !hasImage) {
      setViewMode('tree');
    }
  }, [mindmap, hasBranches, hasImage]);

  const zoomIn = () => setZoom((z) => Math.min(1.8, Math.round((z + 0.15) * 100) / 100));
  const zoomOut = () => setZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100));
  const resetZoom = () => setZoom(1);

  const toggleSelfTest = () => {
    setSelfTestMode((prev) => {
      const next = !prev;
      if (next) {
        setRevealedLeafIds({});
        setCollapsedBranchIds({});
      }
      return next;
    });
  };

  const toggleLeafReveal = (leafId: string) => {
    setRevealedLeafIds((prev) => ({ ...prev, [leafId]: !prev[leafId] }));
  };

  const toggleBranchCollapse = (branchId: string) => {
    setCollapsedBranchIds((prev) => ({ ...prev, [branchId]: !prev[branchId] }));
  };

  const revealAllLeaves = () => {
    const all: Record<string, boolean> = {};
    mindmap.branches.forEach((b) =>
      b.children.forEach((c) => {
        all[c.id] = true;
      })
    );
    setRevealedLeafIds(all);
  };

  const hideAllLeaves = () => {
    setRevealedLeafIds({});
  };

  const totalLeaves = mindmap.branches.reduce((sum, b) => sum + b.children.length, 0);
  const revealedCount = Object.values(revealedLeafIds).filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
        {/* Left: Mode switcher & Self-test toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          {hasBranches && hasImage && (
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode('tree')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'tree'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Sơ đồ nhánh tương tác</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('image')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'image'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>Ảnh sơ đồ</span>
              </button>
            </div>
          )}

          {viewMode === 'tree' && hasBranches && (
            <>
              <button
                type="button"
                onClick={toggleSelfTest}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selfTestMode
                    ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {selfTestMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>
                  {selfTestMode ? 'Đang bật: Tự kiểm tra trí nhớ' : 'Ẩn nhánh tự kiểm tra'}
                </span>
              </button>

              {selfTestMode && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-mono tabular-nums text-emerald-700">
                    Đã mở {revealedCount}/{totalLeaves}
                  </span>
                  <button
                    type="button"
                    onClick={revealAllLeaves}
                    className="whitespace-nowrap font-medium text-sky-700 hover:underline"
                  >
                    Hiện tất cả
                  </button>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={hideAllLeaves}
                    className="whitespace-nowrap font-medium text-slate-600 hover:underline"
                  >
                    Ẩn lại
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={zoomOut}
            disabled={zoom <= 0.6}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
            aria-label="Thu nhỏ sơ đồ"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[48px] text-center font-mono text-xs font-medium tabular-nums text-slate-700">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={zoomIn}
            disabled={zoom >= 1.8}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
            aria-label="Phóng to sơ đồ"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetZoom}
            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
            title="Đưa tỷ lệ về 100%"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Đặt lại</span>
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="overflow-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {viewMode === 'image' && hasImage ? (
            <div className="mx-auto max-w-4xl">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <SafeImage
                  src={mindmap.imageUrl}
                  alt={mindmap.imageCaption || mindmap.rootTitle}
                  className="h-auto w-full object-contain"
                  fallbackTitle={mindmap.rootTitle}
                />
              </div>
              {mindmap.imageCaption && (
                <p className="mt-3 text-center text-sm text-slate-600">
                  <FormulaText text={mindmap.imageCaption} />
                </p>
              )}
            </div>
          ) : hasBranches ? (
            <div className="mx-auto max-w-5xl">
              {/* Central Root Node */}
              <div className="flex flex-col items-center">
                <div className="rounded-2xl border-2 border-sky-600 bg-sky-600 px-6 py-4 text-center text-white shadow-sm">
                  {mindmap.rootSubtitle && (
                    <p className="text-xs font-medium text-sky-100">{mindmap.rootSubtitle}</p>
                  )}
                  <h3 className="mt-0.5 text-lg font-bold tracking-tight sm:text-xl">
                    <FormulaText text={mindmap.rootTitle} />
                  </h3>
                </div>
                <div className="h-7 w-0.5 bg-slate-300" aria-hidden="true" />
                <div className="hidden h-0.5 w-3/4 bg-slate-300 md:block" aria-hidden="true" />
              </div>

              {/* Branches Grid */}
              <div className="mt-4 grid grid-cols-1 gap-5 md:mt-6 md:grid-cols-2">
                {mindmap.branches.map((branch) => {
                  const tone = BRANCH_TONE_STYLES[branch.tone] || BRANCH_TONE_STYLES.sky;
                  const isCollapsed = Boolean(collapsedBranchIds[branch.id]);

                  return (
                    <div
                      key={branch.id}
                      className={`overflow-hidden rounded-2xl border ${tone.border} bg-white`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleBranchCollapse(branch.id)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${tone.headerBg}`}
                      >
                        <span className={`text-sm font-semibold ${tone.headerText}`}>
                          <FormulaText text={branch.title} />
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">{branch.children.length} ý</span>
                          {isCollapsed ? (
                            <ChevronRight className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </button>

                      {!isCollapsed && (
                        <ul className="divide-y divide-slate-100 p-3">
                          {branch.children.map((leaf) => {
                            const hidden = selfTestMode && !revealedLeafIds[leaf.id];
                            return (
                              <li key={leaf.id} className="py-2 first:pt-1 last:pb-1">
                                {hidden ? (
                                  <button
                                    type="button"
                                    onClick={() => toggleLeafReveal(leaf.id)}
                                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 text-left text-xs font-medium text-slate-600 transition-colors hover:border-sky-400 hover:bg-sky-50/50 hover:text-sky-800"
                                  >
                                    <span>Nhấn để kiểm tra nhánh kiến thức đang ẩn</span>
                                    <Eye className="h-4 w-4 shrink-0 text-sky-600" />
                                  </button>
                                ) : (
                                  <div
                                    onClick={
                                      selfTestMode ? () => toggleLeafReveal(leaf.id) : undefined
                                    }
                                    className={`rounded-xl px-2.5 py-2 transition-colors ${
                                      selfTestMode ? 'cursor-pointer hover:bg-slate-50' : ''
                                    }`}
                                  >
                                    <div className="flex items-start gap-2.5">
                                      <span
                                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`}
                                        aria-hidden="true"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-slate-900">
                                          <FormulaText text={leaf.label} />
                                        </p>
                                        {leaf.note && (
                                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                            <FormulaText text={leaf.note} />
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              {selfTestMode && (
                <p className="mt-5 text-center text-xs text-slate-500">
                  Mẹo tự học: Hãy tự nhắc lại nội dung từng nhánh trước khi nhấn vào khung ẩn để đối
                  chiếu đáp án.
                </p>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Bài học chưa có dữ liệu sơ đồ tư duy.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
