import { Grade, LessonKeyPoint, LessonKeyPointTone, MindmapBranch, Subject } from '../types';
import { generateFlashcardsFromLesson } from './flashcardGenerator';
import { LessonDraft, ParsedLessonJsonResult } from './lessonJson';
import { generateId } from './media';

const VALID_GRADES: Grade[] = [6, 7, 8, 9];
const BRANCH_TONES: MindmapBranch['tone'][] = ['sky', 'teal', 'emerald', 'amber'];

function inferSubject(raw: string, fallback: Subject = 'matter'): Subject {
  const s = raw.toLowerCase();
  if (s.includes('vật sống') || s.includes('sinh học') || s.includes('tế bào') || s.includes('living')) {
    return 'living';
  }
  if (
    s.includes('năng lượng') ||
    s.includes('vật lý') ||
    s.includes('điện') ||
    s.includes('cơ học') ||
    s.includes('quang') ||
    s.includes('energy')
  ) {
    return 'energy';
  }
  if (s.includes('trái đất') || s.includes('bầu trời') || s.includes('thiên văn') || s.includes('earth')) {
    return 'earth';
  }
  if (s.includes('chất') || s.includes('hóa') || s.includes('phản ứng') || s.includes('matter')) {
    return 'matter';
  }
  return fallback;
}

function inferKeyPointTone(heading: string, content: string): LessonKeyPointTone {
  const h = heading.toLowerCase();
  if (
    h.includes('công thức') ||
    h.includes('phương trình') ||
    h.includes('pthh') ||
    h.includes('biểu thức') ||
    /\$\$|\\\[/.test(content)
  ) {
    return 'formula';
  }
  if (h.includes('ví dụ') || h.includes('bài tập') || h.includes('vận dụng') || h.includes('minh họa')) {
    return 'example';
  }
  if (
    h.includes('trọng tâm') ||
    h.includes('định luật') ||
    h.includes('lưu ý') ||
    h.includes('ghi nhớ') ||
    h.includes('kết luận')
  ) {
    return 'important';
  }
  return 'concept';
}

function stripOuterMarkdown(text: string): string {
  return text.replace(/^\*\*|\*\*$/g, '').replace(/^==|==$/g, '').trim();
}

/**
 * Parse a Markdown + LaTeX document (supports #, ##, ###, lists, tables, quotes,
 * $...$, $$...$$, \(...\), \[...\], \ce{...}) into a structured LessonDraft.
 */
export function parseMarkdownLesson(
  rawText: string,
  baseDraft?: LessonDraft
): ParsedLessonJsonResult {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return {
      ok: false,
      lessons: [],
      error: 'Vui lòng dán nội dung Markdown / LaTeX hoặc tải tệp .md / .tex.',
    };
  }

  let title = baseDraft?.title || '';
  let subject: Subject = baseDraft?.subject || 'matter';
  let grade: Grade = baseDraft?.grade || 8;
  let explicitSubjectFound = false;

  const lines = normalized.split('\n');
  let startIdx = 0;

  // Optional YAML frontmatter (--- ... ---)
  if (lines[0]?.trim() === '---') {
    const closeIdx = lines.slice(1).findIndex((l) => l.trim() === '---');
    if (closeIdx !== -1) {
      const fmLines = lines.slice(1, closeIdx + 1);
      fmLines.forEach((line) => {
        const match = line.match(/^([^:]+):\s*(.+)$/);
        if (!match) return;
        const key = match[1].trim().toLowerCase();
        const val = match[2].trim().replace(/^["']|["']$/g, '');
        if (key === 'title' || key === 'tên bài' || key === 'bài') {
          title = val;
        } else if (key === 'subject' || key === 'chủ đề' || key === 'phân môn') {
          subject = inferSubject(val, subject);
          explicitSubjectFound = true;
        } else if (key === 'grade' || key === 'lớp' || key === 'khối') {
          const g = Number(val.replace(/[^\d]/g, ''));
          if (VALID_GRADES.includes(g as Grade)) grade = g as Grade;
        }
      });
      startIdx = closeIdx + 2;
    }
  }

  const introLines: string[] = [];
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let currentSection: { heading: string; lines: string[] } | null = null;
  let insideFence = false;

  for (let i = startIdx; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      insideFence = !insideFence;
      if (currentSection) currentSection.lines.push(line);
      else introLines.push(line);
      continue;
    }

    if (!insideFence) {
      // H1 heading -> lesson title
      const h1Match = trimmed.match(/^#\s+(.+)$/);
      if (h1Match && !title) {
        title = h1Match[1].trim();
        continue;
      }

      // Inline metadata lines before sections (e.g. "Chủ đề: ..." / "Lớp: 8")
      if (!currentSection) {
        const metaSubj = trimmed.match(/^(?:\*\*)?(?:chủ đề|phân môn|subject)(?:\*\*)?:\s*(.+)$/i);
        if (metaSubj) {
          subject = inferSubject(metaSubj[1], subject);
          explicitSubjectFound = true;
          continue;
        }
        const metaGrade = trimmed.match(/^(?:\*\*)?(?:lớp|khối|grade)(?:\*\*)?:\s*(.+)$/i);
        if (metaGrade) {
          const g = Number(metaGrade[1].replace(/[^\d]/g, ''));
          if (VALID_GRADES.includes(g as Grade)) grade = g as Grade;
          continue;
        }
      }

      // H2 heading -> new structured key-point section
      const h2Match = trimmed.match(/^##\s+(.+)$/);
      if (h2Match) {
        currentSection = { heading: h2Match[1].trim(), lines: [] };
        sections.push(currentSection);
        continue;
      }
    }

    if (currentSection) {
      currentSection.lines.push(line);
    } else {
      introLines.push(line);
    }
  }

  if (!title) {
    const firstNonEmpty = introLines.find((l) => l.trim().length > 0)?.trim() || '';
    title = stripOuterMarkdown(firstNonEmpty.replace(/^#+\s*/, '')).slice(0, 120) || 'Bài học mới';
  }

  if (!explicitSubjectFound) {
    subject = inferSubject(`${title} ${normalized.slice(0, 400)}`, subject);
  }

  const summary = introLines.join('\n').trim();

  const keyPoints: LessonKeyPoint[] = sections
    .map((sec) => {
      const content = sec.lines.join('\n').trim();
      if (!sec.heading && !content) return null;
      return {
        id: generateId('kp'),
        title: sec.heading,
        content,
        tone: inferKeyPointTone(sec.heading, content),
      };
    })
    .filter((kp): kp is LessonKeyPoint => Boolean(kp));

  // Build Mindmap branches cleanly from parsed H2 sections & bullet points
  const branches: MindmapBranch[] = [];
  sections.forEach((sec, idx) => {
    const bulletItems: MindmapBranch['children'] = [];
    sec.lines.forEach((line) => {
      const m = line.trim().match(/^(?:[-*+]|\d+\.)\s+(.+)$/);
      if (!m) return;
      const body = m[1].trim();
      const colonSplit = body.match(/^([^:]{2,70}):\s+(.+)$/);
      if (colonSplit) {
        bulletItems.push({
          id: generateId('lf'),
          label: stripOuterMarkdown(colonSplit[1]),
          note: colonSplit[2].trim(),
        });
      } else {
        bulletItems.push({
          id: generateId('lf'),
          label: body,
          note: '',
        });
      }
    });

    if (bulletItems.length > 0) {
      branches.push({
        id: generateId('br'),
        title: sec.heading,
        tone: BRANCH_TONES[idx % BRANCH_TONES.length],
        children: bulletItems,
      });
    } else {
      const firstLine = sec.lines.map((l) => l.trim()).find(Boolean) || '';
      if (firstLine) {
        branches.push({
          id: generateId('br'),
          title: sec.heading,
          tone: BRANCH_TONES[idx % BRANCH_TONES.length],
          children: [{ id: generateId('lf'), label: sec.heading, note: firstLine }],
        });
      }
    }
  });

  if (branches.length === 0) {
    branches.push({
      id: generateId('br'),
      title: '1. Kiến thức trọng tâm',
      tone: 'sky',
      children: [
        {
          id: generateId('lf'),
          label: title,
          note: summary || normalized.slice(0, 220),
        },
      ],
    });
  }

  const draft: LessonDraft = {
    title,
    subject,
    grade,
    summary: summary || (keyPoints.length === 0 ? normalized : ''),
    coverImage: baseDraft?.coverImage || '',
    keyPoints:
      keyPoints.length > 0
        ? keyPoints
        : [
            {
              id: generateId('kp'),
              title: 'Nội dung trọng tâm',
              content: normalized,
              tone: inferKeyPointTone(title, normalized),
            },
          ],
    virtualLab: baseDraft?.virtualLab || {
      enabled: false,
      title: 'Thí nghiệm ảo',
      embedUrl: '',
      instructions: '',
    },
    experimentVideo: baseDraft?.experimentVideo || {
      enabled: false,
      title: 'Video thực nghiệm',
      videoUrl: '',
      homeGuideSteps: [],
    },
    mindmap: {
      rootTitle: title,
      rootSubtitle: '',
      imageUrl: baseDraft?.mindmap.imageUrl || '',
      imageCaption: baseDraft?.mindmap.imageCaption || '',
      branches,
    },
    flashcards: [],
  };

  draft.flashcards = generateFlashcardsFromLesson(draft);
  return { ok: true, lessons: [draft] };
}

export const SAMPLE_MARKDOWN_LESSON = `# Định luật Ohm và Điện trở dây dẫn
Chủ đề: Năng lượng và sự biến đổi
Lớp: 9

Khám phá mối liên hệ giữa ==cường độ dòng điện==, **hiệu điện thế** và **điện trở** trong đoạn mạch: $I = \\frac{U}{R}$.

## 1. Định luật Ohm (Kiến thức trọng tâm)
> Cường độ dòng điện chạy qua dây dẫn **tỉ lệ thuận** với hiệu điện thế đặt vào hai đầu dây và **tỉ lệ nghịch** với điện trở của dây.

$$
I = \\frac{U}{R}
$$

- **Cường độ dòng điện** ($I$): đơn vị là Ampe ($\\text{A}$)
- **Hiệu điện thế** ($U$): đơn vị là Vôn ($\\text{V}$)
- **Điện trở** ($R$): đơn vị là Ôm ($\\Omega$)

## 2. Bảng hệ thức mạch nối tiếp & song song
| Đại lượng | Mạch nối tiếp | Mạch song song |
| --- | --- | --- |
| Cường độ dòng điện | $I = I_1 = I_2$ | $I = I_1 + I_2$ |
| Hiệu điện thế | $U = U_1 + U_2$ | $U = U_1 = U_2$ |
| Điện trở tương đương | $R_{\\text{tđ}} = R_1 + R_2$ | $\\frac{1}{R_{\\text{tđ}}} = \\frac{1}{R_1} + \\frac{1}{R_2}$ |

## 3. Ví dụ vận dụng
Đặt hiệu điện thế $U = 12\\text{ V}$ vào hai đầu điện trở $R = 6\\,\\Omega$. Cường độ dòng điện chạy qua điện trở là:
\\[
I = \\frac{U}{R} = \\frac{12}{6} = 2\\text{ A}
\\]
`;
