export type FormulaCategory = 'math' | 'chemistry' | 'physics';

export interface FormulaPreset {
  id: string;
  label: string;
  latex: string;
  title: string;
  /** Optional KaTeX snippet used for button preview if different from inserted latex */
  previewLatex?: string;
}

export interface FormulaSegment {
  type: 'text' | 'inline' | 'block';
  content: string;
}

export const FORMULA_CATEGORIES: Array<{ id: FormulaCategory; label: string }> = [
  { id: 'math', label: 'Toán học' },
  { id: 'chemistry', label: 'Hóa học' },
  { id: 'physics', label: 'Vật lý · Đơn vị' },
];

export const FORMULA_PRESETS: Record<FormulaCategory, FormulaPreset[]> = {
  math: [
    { id: 'frac', label: 'Phân số', latex: '\\frac{a}{b}', title: 'Phân số a/b' },
    { id: 'pow2', label: 'Bình phương', latex: 'x^2', title: 'Lũy thừa bậc 2' },
    { id: 'pow3', label: 'Lập phương', latex: 'x^3', title: 'Lũy thừa bậc 3' },
    { id: 'pown', label: 'Lũy thừa n', latex: 'a^n', title: 'Lũy thừa bậc n' },
    { id: 'sqrt', label: 'Căn bậc 2', latex: '\\sqrt{a}', title: 'Căn bậc hai' },
    { id: 'cbrt', label: 'Căn bậc 3', latex: '\\sqrt[3]{a}', title: 'Căn bậc ba' },
    { id: 'times', label: 'Nhân', latex: '\\times', title: 'Dấu nhân' },
    { id: 'cdot', label: 'Chấm nhân', latex: '\\cdot', title: 'Dấu nhân chấm' },
    { id: 'div', label: 'Chia', latex: '\\div', title: 'Dấu chia' },
    { id: 'pm', label: 'Cộng trừ', latex: '\\pm', title: 'Cộng hoặc trừ' },
    { id: 'neq', label: 'Khác', latex: '\\neq', title: 'Khác nhau' },
    { id: 'approx', label: 'Xấp xỉ', latex: '\\approx', title: 'Xấp xỉ bằng' },
    { id: 'le', label: 'Nhỏ hơn hoặc bằng', latex: '\\le', title: 'Nhỏ hơn hoặc bằng' },
    { id: 'ge', label: 'Lớn hơn hoặc bằng', latex: '\\ge', title: 'Lớn hơn hoặc bằng' },
    { id: 'pi', label: 'Pi', latex: '\\pi', title: 'Số Pi' },
    { id: 'deg', label: 'Độ', latex: '^\\circ', previewLatex: '90^\\circ', title: 'Ký hiệu độ' },
    { id: 'angle', label: 'Góc', latex: '\\widehat{ABC}', title: 'Góc ABC' },
    { id: 'tri', label: 'Tam giác', latex: '\\triangle ABC', title: 'Tam giác ABC' },
    { id: 'perp', label: 'Vuông góc', latex: '\\perp', title: 'Vuông góc' },
    { id: 'parallel', label: 'Song song', latex: '\\parallel', title: 'Song song' },
    { id: 'abs', label: 'Giá trị tuyệt đối', latex: '|x|', title: 'Giá trị tuyệt đối' },
    { id: 'percent', label: 'Phần trăm', latex: '\\%', previewLatex: '100\\%', title: 'Phần trăm' },
  ],
  chemistry: [
    { id: 'sub', label: 'Chỉ số dưới', latex: '\\text{X}_2', title: 'Chỉ số nguyên tử' },
    { id: 'ion_pos', label: 'Ion dương', latex: '\\text{Fe}^{2+}', title: 'Điện tích ion dương' },
    { id: 'ion_neg', label: 'Ion âm', latex: '\\text{SO}_4^{2-}', title: 'Gốc axit / Ion âm' },
    { id: 'arrow', label: 'Mũi tên', latex: '\\rightarrow', title: 'Mũi tên phản ứng' },
    {
      id: 'arrow_t',
      label: 'Đun nóng',
      latex: '\\xrightarrow{t^\\circ}',
      title: 'Phản ứng cần nhiệt độ',
    },
    {
      id: 'arrow_xt',
      label: 'Xúc tác',
      latex: '\\xrightarrow{\\text{xt}}',
      title: 'Phản ứng có xúc tác',
    },
    {
      id: 'arrow_dp',
      label: 'Điện phân',
      latex: '\\xrightarrow{\\text{đp}}',
      title: 'Phản ứng điện phân',
    },
    { id: 'rev', label: 'Thuận nghịch', latex: '\\rightleftharpoons', title: 'Phản ứng thuận nghịch' },
    { id: 'gas', label: 'Khí bay lên', latex: '\\uparrow', title: 'Chất khí bay lên' },
    { id: 'ppt', label: 'Kết tủa', latex: '\\downarrow', title: 'Chất kết tủa' },
    { id: 'h2o', label: 'H2O', latex: '\\text{H}_2\\text{O}', title: 'Nước' },
    { id: 'co2', label: 'CO2', latex: '\\text{CO}_2', title: 'Carbon dioxide' },
    { id: 'o2', label: 'O2', latex: '\\text{O}_2', title: 'Oxygen' },
    { id: 'h2', label: 'H2', latex: '\\text{H}_2', title: 'Hydrogen' },
    { id: 'h2so4', label: 'H2SO4', latex: '\\text{H}_2\\text{SO}_4', title: 'Sulfuric acid' },
    { id: 'hcl', label: 'HCl', latex: '\\text{HCl}', title: 'Hydrochloric acid' },
    { id: 'naoh', label: 'NaOH', latex: '\\text{NaOH}', title: 'Sodium hydroxide' },
    { id: 'caco3', label: 'CaCO3', latex: '\\text{CaCO}_3', title: 'Calcium carbonate' },
    { id: 'mol_m', label: 'n = m/M', latex: 'n = \\frac{m}{M}', title: 'Số mol theo khối lượng' },
    {
      id: 'mol_v',
      label: 'n = V/24,79',
      latex: 'n = \\frac{V}{24{,}79}',
      title: 'Số mol khí ở đkc (25°C, 1 bar)',
    },
    { id: 'cm', label: 'CM = n/V', latex: 'C_M = \\frac{n}{V}', title: 'Nồng độ mol' },
    {
      id: 'c_percent',
      label: 'C%',
      latex: 'C\\% = \\frac{m_{\\text{ct}}}{m_{\\text{dd}}} \\cdot 100\\%',
      title: 'Nồng độ phần trăm',
    },
  ],
  physics: [
    { id: 'speed', label: 'v = s/t', latex: 'v = \\frac{s}{t}', title: 'Tốc độ' },
    { id: 'weight', label: 'P = 10m', latex: 'P = 10 \\cdot m', title: 'Trọng lượng' },
    { id: 'density', label: 'D = m/V', latex: 'D = \\frac{m}{V}', title: 'Khối lượng riêng' },
    { id: 'pressure', label: 'p = F/S', latex: 'p = \\frac{F}{S}', title: 'Áp suất' },
    { id: 'work', label: 'A = F.s', latex: 'A = F \\cdot s', title: 'Công cơ học' },
    { id: 'power', label: 'P = A/t', latex: '\\mathcal{P} = \\frac{A}{t}', title: 'Công suất' },
    { id: 'ohm', label: 'I = U/R', latex: 'I = \\frac{U}{R}', title: 'Định luật Ohm' },
    { id: 'res', label: 'R = ρl/S', latex: 'R = \\rho \\frac{l}{S}', title: 'Điện trở dây dẫn' },
    { id: 'epower', label: 'P = U.I', latex: '\\mathcal{P} = U \\cdot I', title: 'Công suất điện' },
    { id: 'joule', label: 'Q = I²Rt', latex: 'Q = I^2 \\cdot R \\cdot t', title: 'Nhiệt lượng tỏa ra' },
    { id: 'delta', label: 'Delta', latex: '\\Delta t', title: 'Độ biến thiên' },
    { id: 'ohm_unit', label: 'Ohm', latex: '\\Omega', title: 'Đơn vị Ohm' },
    { id: 'celsius', label: '°C', latex: '^\\circ\\text{C}', previewLatex: '25^\\circ\\text{C}', title: 'Độ C' },
    { id: 'ms', label: 'm/s', latex: '\\text{m/s}', title: 'Mét trên giây' },
    { id: 'kmh', label: 'km/h', latex: '\\text{km/h}', title: 'Kilômét trên giờ' },
    { id: 'kgm3', label: 'kg/m³', latex: '\\text{kg/m}^3', title: 'Kilôgam trên mét khối' },
    { id: 'gmol', label: 'g/mol', latex: '\\text{g/mol}', title: 'Khối lượng mol' },
  ],
};

/**
 * Convert plain middle-school chemistry notation into crisp KaTeX LaTeX.
 * Examples:
 * - "H2SO4 + 2NaOH -> Na2SO4 + 2H2O"
 * - "CaCO3 -(t)-> CaO + CO2(k)"
 * - "Zn + 2HCl -> ZnCl2 + H2(k)"
 * - "AgNO3 + NaCl -> AgCl(kt) + NaNO3"
 */
export function convertChemistryShortcut(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const normalized = trimmed
    .replace(/-\(t\)\s*->|->\s*\(t\)/gi, ' \\xrightarrow{t^\\circ} ')
    .replace(/-\(xt\)\s*->|->\s*\(xt\)/gi, ' \\xrightarrow{\\text{xt}} ')
    .replace(/-\(dp\)\s*->|-\(đp\)\s*->|->\s*\(dp\)|->\s*\(đp\)/gi, ' \\xrightarrow{\\text{đp}} ')
    .replace(/<->|<=>|⇌/g, ' \\rightleftharpoons ')
    .replace(/->|→/g, ' \\rightarrow ')
    .replace(/\s*\+\s*/g, ' + ');

  const tokens = normalized.split(/\s+/).filter(Boolean);

  return tokens
    .map((token) => {
      if (token === '+' || token === '=' || token.startsWith('\\')) {
        return token;
      }

      let suffix = '';
      let core = token;
      if (/\(k\)$/i.test(core) || core.endsWith('↑')) {
        suffix = '\\uparrow';
        core = core.replace(/\(k\)$/i, '').replace(/↑$/, '');
      } else if (/\(kt\)$/i.test(core) || core.endsWith('↓')) {
        suffix = '\\downarrow';
        core = core.replace(/\(kt\)$/i, '').replace(/↓$/, '');
      }

      const coeffMatch = core.match(/^(\d+)([A-Za-z(].*)$/);
      const coeff = coeffMatch ? coeffMatch[1] : '';
      const formula = coeffMatch ? coeffMatch[2] : core;

      if (!/[A-Za-z]/.test(formula)) {
        return `${core}${suffix}`;
      }

      const formatted = formula.replace(
        /([A-Za-z]+|\))(\d+)/g,
        (_m, unit: string, num: string) => {
          const renderedUnit = unit === ')' ? ')' : `\\text{${unit}}`;
          const renderedNum = num.length > 1 ? `{${num}}` : num;
          return `${renderedUnit}_${renderedNum}`;
        }
      );

      const finalFormula = formatted.replace(
        /(\\text\{[^}]*\})|([A-Za-z]+)/g,
        (match, alreadyText: string | undefined, plainLetters: string | undefined) => {
          if (alreadyText) return alreadyText;
          return `\\text{${plainLetters || match}}`;
        }
      );

      return `${coeff}${finalFormula}${suffix}`;
    })
    .join(' ');
}

/**
 * Preprocess LaTeX before passing to KaTeX:
 * Converts \ce{...} (mhchem chemical equation syntax) into KaTeX-compatible LaTeX.
 */
export function preprocessLatex(expr: string): string {
  if (!expr) return '';
  if (!expr.includes('\\ce{')) return expr;

  let result = '';
  let i = 0;
  while (i < expr.length) {
    if (expr.startsWith('\\ce{', i)) {
      let depth = 1;
      let j = i + 4;
      while (j < expr.length && depth > 0) {
        if (expr[j] === '{') depth += 1;
        else if (expr[j] === '}') depth -= 1;
        j += 1;
      }
      const inner = expr.slice(i + 4, depth === 0 ? j - 1 : j);
      // Handle mhchem reaction condition arrows like ->[t^\circ] or ->[xt]
      const normalizedInner = inner
        .replace(/->\[([^\]]+)\]/g, ' \\xrightarrow{$1} ')
        .replace(/<=>/g, ' \\rightleftharpoons ')
        .replace(/\s+\^(\s|$)/g, ' (k)$1')
        .replace(/\s+v(\s|$)/g, ' (kt)$1');
      result += convertChemistryShortcut(normalizedInner);
      i = j;
      continue;
    }
    result += expr[i];
    i += 1;
  }
  return result;
}

/**
 * Parse text containing $...$, \(...\) (inline) and $$...$$, \[...\] (block) LaTeX formulas.
 * Unmatched single '$' signs remain plain text.
 */
export function parseFormulaSegments(input: string): FormulaSegment[] {
  if (!input || (!input.includes('$') && !input.includes('\\(') && !input.includes('\\['))) {
    return input ? [{ type: 'text', content: input }] : [];
  }

  const segments: FormulaSegment[] = [];
  let i = 0;
  let textBuffer = '';

  const flushText = () => {
    if (textBuffer) {
      segments.push({ type: 'text', content: textBuffer });
      textBuffer = '';
    }
  };

  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') {
      textBuffer += '$';
      i += 2;
      continue;
    }

    // Block math \[...\]
    if (input[i] === '\\' && input[i + 1] === '[') {
      const endIdx = input.indexOf('\\]', i + 2);
      if (endIdx !== -1) {
        const expr = input.slice(i + 2, endIdx).trim();
        if (expr) {
          flushText();
          segments.push({ type: 'block', content: expr });
          i = endIdx + 2;
          continue;
        }
      }
    }

    // Inline math \(...\)
    if (input[i] === '\\' && input[i + 1] === '(') {
      const endIdx = input.indexOf('\\)', i + 2);
      if (endIdx !== -1) {
        const expr = input.slice(i + 2, endIdx).trim();
        if (expr) {
          flushText();
          segments.push({ type: 'inline', content: expr });
          i = endIdx + 2;
          continue;
        }
      }
    }

    // Block math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const endIdx = input.indexOf('$$', i + 2);
      if (endIdx !== -1) {
        const expr = input.slice(i + 2, endIdx).trim();
        if (expr) {
          flushText();
          segments.push({ type: 'block', content: expr });
          i = endIdx + 2;
          continue;
        }
      }
      textBuffer += '$$';
      i += 2;
      continue;
    }

    // Inline math $...$
    if (input[i] === '$') {
      let endIdx = -1;
      for (let j = i + 1; j < input.length; j += 1) {
        if (input[j] === '\\' && input[j + 1] === '$') {
          j += 1;
          continue;
        }
        if (input[j] === '\n') {
          break;
        }
        if (input[j] === '$') {
          endIdx = j;
          break;
        }
      }

      if (endIdx !== -1) {
        const expr = input.slice(i + 1, endIdx).trim();
        if (expr) {
          flushText();
          segments.push({ type: 'inline', content: expr });
          i = endIdx + 1;
          continue;
        }
      }

      textBuffer += '$';
      i += 1;
      continue;
    }

    textBuffer += input[i];
    i += 1;
  }

  flushText();
  return segments;
}

export function hasFormula(text: string): boolean {
  if (!text) return false;
  if (!text.includes('$') && !text.includes('\\(') && !text.includes('\\[') && !text.includes('```latex') && !text.includes('```math')) {
    return false;
  }
  if (/```(?:latex|math)\b/i.test(text)) return true;
  return parseFormulaSegments(text).some((s) => s.type !== 'text');
}

export function hasMarkdownSyntax(text: string): boolean {
  if (!text) return false;
  return (
    /(^|\n)\s{0,3}(#{1,4}\s+\S|[-*+]\s+\S|\d+\.\s+\S|>\s+\S|---\s*$|```|\|[^|\n]+\|)/m.test(text) ||
    /(\*\*[^*\n]+\*\*|==[^=\n]+==|!![^!\n]+!!|\+\+[^+\n]+\+\+|__[^_\n]+__|~~[^~\n]+~~|`[^`\n]+`|\*[^*\s\n][^*\n]*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/.test(
      text
    )
  );
}

export function detectContentLanguages(text: string): {
  hasLatex: boolean;
  hasMarkdown: boolean;
} {
  return {
    hasLatex: hasFormula(text),
    hasMarkdown: hasMarkdownSyntax(text),
  };
}

export function hasRichOrFormula(text: string): boolean {
  if (!text) return false;
  return hasFormula(text) || hasMarkdownSyntax(text);
}

export interface TextFormatAction {
  id:
    | 'bold'
    | 'italic'
    | 'underline'
    | 'highlight'
    | 'key'
    | 'note'
    | 'code'
    | 'heading'
    | 'bullet'
    | 'quote'
    | 'table';
  label: string;
  open: string;
  close: string;
  placeholder: string;
  isBlock?: boolean;
}

export const TEXT_FORMAT_ACTIONS: TextFormatAction[] = [
  { id: 'bold', label: 'Tô đậm', open: '**', close: '**', placeholder: 'từ khóa đậm' },
  { id: 'italic', label: 'In nghiêng', open: '*', close: '*', placeholder: 'chữ nghiêng' },
  { id: 'underline', label: 'Gạch chân', open: '__', close: '__', placeholder: 'gạch chân' },
  { id: 'highlight', label: 'Highlight vàng', open: '==', close: '==', placeholder: 'kiến thức nổi bật' },
  { id: 'key', label: 'Trọng tâm xanh', open: '!!', close: '!!', placeholder: 'ý trọng tâm' },
  { id: 'note', label: 'Ghi nhớ xanh lá', open: '++', close: '++', placeholder: 'ghi nhớ' },
  { id: 'code', label: 'Mã / Ký hiệu', open: '`', close: '`', placeholder: 'ký hiệu' },
  { id: 'heading', label: 'Tiêu đề', open: '### ', close: '', placeholder: 'Tiêu đề mục', isBlock: true },
  { id: 'bullet', label: 'Danh sách', open: '- ', close: '', placeholder: 'Ý chính', isBlock: true },
  { id: 'quote', label: 'Trích dẫn', open: '> ', close: '', placeholder: 'Ghi chú quan trọng', isBlock: true },
  {
    id: 'table',
    label: 'Bảng',
    open: '| Đại lượng | Ký hiệu | Đơn vị |\n| --- | --- | --- |\n| ',
    close: ' | $I$ | Ampe (A) |',
    placeholder: 'Cường độ dòng điện',
    isBlock: true,
  },
];

export function wrapSelectionWithFormat(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  open: string,
  close: string,
  placeholder: string,
  isBlock = false
): { nextValue: string; nextSelStart: number; nextSelEnd: number } {
  const before = value.slice(0, selectionStart);
  const selected = value.slice(selectionStart, selectionEnd);
  const after = value.slice(selectionEnd);

  // Toggle off if inline selection is already wrapped with exact tokens
  if (!isBlock && selected && open && close && before.endsWith(open) && after.startsWith(close)) {
    const nextValue = `${before.slice(0, -open.length)}${selected}${after.slice(close.length)}`;
    const nextSelStart = selectionStart - open.length;
    return {
      nextValue,
      nextSelStart,
      nextSelEnd: nextSelStart + selected.length,
    };
  }

  const leadingNewline = isBlock && before.length > 0 && !before.endsWith('\n') ? '\n' : '';
  const inner = selected || placeholder;
  const insertion = `${leadingNewline}${open}${inner}${close}`;
  const nextValue = `${before}${insertion}${after}`;
  const nextSelStart = before.length + leadingNewline.length + open.length;
  const nextSelEnd = nextSelStart + inner.length;

  return { nextValue, nextSelStart, nextSelEnd };
}

/**
 * Strip outer LaTeX delimiters ($...$, $$...$$, \(...\), \[...\]) from user input
 * so the LaTeX composer can normalize cleanly before wrapping.
 */
export function stripLatexDelimiters(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
    return trimmed.slice(2, -2).trim();
  }
  if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4) {
    return trimmed.slice(2, -2).trim();
  }
  if (trimmed.startsWith('\\(') && trimmed.endsWith('\\)') && trimmed.length > 4) {
    return trimmed.slice(2, -2).trim();
  }
  if (trimmed.startsWith('$') && trimmed.endsWith('$') && trimmed.length > 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Insert a LaTeX snippet at the current text selection.
 * Supports both inline ($...$) and display block ($$...$$).
 */
export function insertFormulaAtSelection(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  latex: string,
  displayMode = false
): { nextValue: string; nextCursor: number } {
  const before = value.slice(0, selectionStart);
  const after = value.slice(selectionEnd);
  const cleanLatex = stripLatexDelimiters(latex);

  if (displayMode) {
    const leading = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
    const trailing = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
    const insertion = `${leading}$$\n${cleanLatex}\n$$${trailing}`;
    const nextValue = `${before}${insertion}${after}`;
    return { nextValue, nextCursor: before.length + insertion.length };
  }

  const dollarBeforeCount = (before.match(/(?<!\\)\$/g) || []).length;
  const insideDollar = dollarBeforeCount % 2 === 1 && after.includes('$');

  const needsLeadingSpace =
    !insideDollar && before.length > 0 && !/[\s(\[{:,;]$/.test(before);
  const needsTrailingSpace =
    !insideDollar && after.length > 0 && !/^[\s)\]},.;:!?]/.test(after);

  const insertion = insideDollar
    ? cleanLatex
    : `${needsLeadingSpace ? ' ' : ''}$${cleanLatex}$${needsTrailingSpace ? ' ' : ''}`;

  const nextValue = `${before}${insertion}${after}`;
  const nextCursor = before.length + insertion.length;
  return { nextValue, nextCursor };
}
