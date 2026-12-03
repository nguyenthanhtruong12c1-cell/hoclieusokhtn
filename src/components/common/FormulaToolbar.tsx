import {
  Bold,
  BookmarkCheck,
  Check,
  Code,
  CornerDownLeft,
  FlaskConical,
  Heading3,
  Highlighter,
  Italic,
  List,
  Quote,
  Sparkles,
  Table2,
  Type,
  Underline,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  FORMULA_PRESETS,
  FormulaCategory,
  TEXT_FORMAT_ACTIONS,
  TextFormatAction,
  convertChemistryShortcut,
  stripLatexDelimiters,
} from '../../utils/formula';
import { FormulaChip } from './FormulaText';

interface FormulaToolbarProps {
  activeFieldLabel: string;
  onInsertLatex: (latex: string, displayMode?: boolean) => void;
  onApplyFormat: (action: TextFormatAction) => void;
  onClose: () => void;
}

type ToolbarTab = 'format' | FormulaCategory | 'chem-builder' | 'latex-builder';

const TOOLBAR_TABS: Array<{ id: ToolbarTab; label: string }> = [
  { id: 'format', label: 'Định dạng' },
  { id: 'math', label: 'Toán' },
  { id: 'chemistry', label: 'Hóa' },
  { id: 'physics', label: 'Vật lý' },
  { id: 'chem-builder', label: 'PTHH' },
  { id: 'latex-builder', label: 'LaTeX' },
];

const CHEM_QUICK_EXAMPLES = [
  { label: '2H₂ + O₂', raw: '2H2 + O2 -(t)-> 2H2O' },
  { label: 'Zn + HCl', raw: 'Zn + 2HCl -> ZnCl2 + H2(k)' },
  { label: 'CaCO₃', raw: 'CaCO3 -(t)-> CaO + CO2(k)' },
  { label: 'AgNO₃ + NaCl', raw: 'AgNO3 + NaCl -> AgCl(kt) + NaNO3' },
];

const LATEX_QUICK_EXAMPLES = [
  { label: 'Nghiệm bậc 2', raw: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Định luật Ohm', raw: 'I = \\frac{U}{R}' },
  { label: 'PTHH \\ce{}', raw: '\\ce{Fe + 2HCl -> FeCl2 + H2 ^}' },
  { label: 'Nồng độ %', raw: 'C\\% = \\frac{m_{\\text{ct}}}{m_{\\text{dd}}} \\cdot 100\\%' },
];

export function FormulaToolbar({
  activeFieldLabel,
  onInsertLatex,
  onApplyFormat,
  onClose,
}: FormulaToolbarProps) {
  const [tab, setTab] = useState<ToolbarTab>('math');
  const [chemInput, setChemInput] = useState('');
  const [latexInput, setLatexInput] = useState('');
  const [latexDisplayMode, setLatexDisplayMode] = useState(false);
  const [justInserted, setJustInserted] = useState(false);

  const convertedChemLatex = useMemo(() => convertChemistryShortcut(chemInput), [chemInput]);
  const cleanRawLatex = useMemo(() => stripLatexDelimiters(latexInput), [latexInput]);

  const flashInserted = () => {
    setJustInserted(true);
    window.setTimeout(() => setJustInserted(false), 1200);
  };

  const handleInsertChem = () => {
    if (!convertedChemLatex) return;
    onInsertLatex(convertedChemLatex, false);
    setChemInput('');
    flashInserted();
  };

  const handleInsertRawLatex = () => {
    if (!cleanRawLatex) return;
    onInsertLatex(cleanRawLatex, latexDisplayMode);
    setLatexInput('');
    flashInserted();
  };

  return (
    <div className="border-b border-slate-200/90 bg-slate-50/85 px-6 py-2.5">
      {/* Compact Unified Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg bg-slate-200/65 p-0.5">
          {TOOLBAR_TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-sky-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.id === 'format' && <Type className="h-3 w-3" />}
                {item.id === 'chem-builder' && <FlaskConical className="h-3 w-3" />}
                {item.id === 'latex-builder' && <Code className="h-3 w-3" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeFieldLabel && (
            <span className="hidden text-[11px] text-slate-500 md:inline">
              Chèn vào: <strong className="font-semibold text-slate-700">{activeFieldLabel}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="Ẩn thanh công cụ"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'format' && (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {TEXT_FORMAT_ACTIONS.map((action) => {
            if (action.id === 'bold') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Tô đậm (**chữ**)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-bold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Bold className="h-3.5 w-3.5" />
                  <span>Đậm</span>
                </button>
              );
            }
            if (action.id === 'italic') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="In nghiêng (*chữ*)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
              );
            }
            if (action.id === 'underline') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Gạch chân (__chữ__)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
              );
            }
            if (action.id === 'highlight') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Highlight vàng nổi bật (==chữ==)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                >
                  <Highlighter className="h-3.5 w-3.5 text-amber-600" />
                  <span>Highlight</span>
                </button>
              );
            }
            if (action.id === 'key') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Nhấn mạnh kiến thức trọng tâm (!!chữ!!)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 text-xs font-semibold text-sky-900 transition-colors hover:bg-sky-100"
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                  <span>Trọng tâm</span>
                </button>
              );
            }
            if (action.id === 'note') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Đánh dấu ghi nhớ (++chữ++)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100"
                >
                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Ghi nhớ</span>
                </button>
              );
            }
            if (action.id === 'code') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Mã / Ký hiệu (`code`)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Code className="h-3.5 w-3.5" />
                </button>
              );
            }
            if (action.id === 'heading') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Tiêu đề mục (### Tiêu đề)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Heading3 className="h-3.5 w-3.5" />
                </button>
              );
            }
            if (action.id === 'bullet') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Danh sách gạch đầu dòng (- Ý chính)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              );
            }
            if (action.id === 'quote') {
              return (
                <button
                  key={action.id}
                  type="button"
                  title="Khung trích dẫn (> Ghi chú)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onApplyFormat(action)}
                  className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Quote className="h-3.5 w-3.5" />
                </button>
              );
            }
            return (
              <button
                key={action.id}
                type="button"
                title="Chèn bảng Markdown"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onApplyFormat(action)}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Bảng</span>
              </button>
            );
          })}
        </div>
      )}

      {(tab === 'math' || tab === 'chemistry' || tab === 'physics') && (
        <div className="mt-2 flex flex-wrap gap-1">
          {FORMULA_PRESETS[tab].map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.title}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsertLatex(preset.latex, false)}
              className="inline-flex h-8 items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-900"
            >
              <FormulaChip latex={preset.previewLatex || preset.latex} />
            </button>
          ))}
        </div>
      )}

      {tab === 'chem-builder' && (
        <div className="mt-2 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={chemInput}
              onChange={(e) => setChemInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleInsertChem();
                }
              }}
              placeholder="Ví dụ: H2SO4 + 2NaOH -> Na2SO4 + 2H2O hoặc CaCO3 -(t)-> CaO + CO2(k)"
              className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={!convertedChemLatex}
              onClick={handleInsertChem}
              className="inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-45"
            >
              {justInserted ? <Check className="h-3.5 w-3.5" /> : <CornerDownLeft className="h-3.5 w-3.5" />}
              <span>{justInserted ? 'Đã chèn' : 'Chèn'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {CHEM_QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setChemInput(ex.raw)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-emerald-300 hover:text-emerald-800"
                >
                  {ex.label}
                </button>
              ))}
            </div>
            {convertedChemLatex && (
              <div className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-white px-2.5 py-0.5 text-xs text-slate-900">
                <FormulaChip latex={convertedChemLatex} />
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'latex-builder' && (
        <div className="mt-2 space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={latexInput}
              onChange={(e) => setLatexInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleInsertRawLatex();
                }
              }}
              placeholder="Nhập mã LaTeX: \frac{a}{b}, \sqrt{x}, \ce{Fe + 2HCl -> FeCl2 + H2 ^}"
              className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            <div className="inline-flex shrink-0 items-center rounded-lg bg-white p-0.5 ring-1 ring-slate-200">
              <button
                type="button"
                onClick={() => setLatexDisplayMode(false)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  !latexDisplayMode ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                $...$
              </button>
              <button
                type="button"
                onClick={() => setLatexDisplayMode(true)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  latexDisplayMode ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                $$...$$
              </button>
            </div>
            <button
              type="button"
              disabled={!cleanRawLatex}
              onClick={handleInsertRawLatex}
              className="inline-flex h-8 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-45"
            >
              {justInserted ? <Check className="h-3.5 w-3.5" /> : <CornerDownLeft className="h-3.5 w-3.5" />}
              <span>{justInserted ? 'Đã chèn' : 'Chèn'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {LATEX_QUICK_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => setLatexInput(ex.raw)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-800"
                >
                  {ex.label}
                </button>
              ))}
            </div>
            {cleanRawLatex && (
              <div className="flex items-center gap-1.5 rounded-md border border-indigo-200 bg-white px-2.5 py-0.5 text-xs text-slate-900">
                <FormulaChip latex={cleanRawLatex} displayMode={latexDisplayMode} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
