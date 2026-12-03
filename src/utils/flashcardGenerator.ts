import { FlashcardItem, Lesson, SUBJECT_META } from '../types';
import { generateId } from './media';

type LessonDraft = Omit<Lesson, 'id' | 'updatedAt'>;

function stripLeadingNumber(text: string): string {
  return text.replace(/^\d+[\.\)\-\s]+/, '').trim();
}

export function generateFlashcardsFromLesson(draft: LessonDraft): FlashcardItem[] {
  const cards: FlashcardItem[] = [];
  const seenFronts = new Set<string>();

  const pushCard = (front: string, back: string) => {
    const cleanFront = front.trim();
    const cleanBack = back.trim();
    if (!cleanFront || !cleanBack) return;
    const key = cleanFront.toLowerCase();
    if (seenFronts.has(key)) return;
    seenFronts.add(key);
    cards.push({
      id: generateId('fc_auto'),
      front: cleanFront,
      back: cleanBack,
    });
  };

  const title = draft.title.trim();
  const subjectLabel = SUBJECT_META[draft.subject].label;

  // 1. Generate cards from Mindmap leaf nodes (highest value atomic concepts)
  draft.mindmap.branches.forEach((branch) => {
    const branchTitle = stripLeadingNumber(branch.title.trim());
    const validLeaves = branch.children.filter((c) => c.label.trim().length > 0);

    // Individual concept cards when a leaf has an explanation note
    validLeaves.forEach((leaf) => {
      const label = leaf.label.trim();
      const note = (leaf.note || '').trim();
      if (note) {
        const alreadyQuestion = label.endsWith('?');
        const front = alreadyQuestion
          ? label
          : branchTitle
            ? `${label} (${branchTitle}) có nội dung/đặc điểm gì?`
            : `Trình bày kiến thức về "${label}"?`;
        pushCard(front, note);
      }
    });

    // Branch overview card when branch has multiple sub-items
    if (branchTitle && validLeaves.length >= 2) {
      const front = title
        ? `Nêu các ý chính của phần "${branchTitle}" trong bài "${title}"?`
        : `Nêu các ý chính của phần "${branchTitle}"?`;
      const back = validLeaves
        .map((c, idx) => {
          const note = (c.note || '').trim();
          return note ? `${idx + 1}. ${c.label.trim()}: ${note}` : `${idx + 1}. ${c.label.trim()}`;
        })
        .join('\n');
      pushCard(front, back);
    } else if (branchTitle && validLeaves.length === 1 && !(validLeaves[0].note || '').trim()) {
      const front = title
        ? `Trong bài "${title}", phần "${branchTitle}" gồm nội dung gì?`
        : `Phần "${branchTitle}" gồm nội dung gì?`;
      pushCard(front, validLeaves[0].label.trim());
    }
  });

  // 2. Generate cards from highlighted Key Points blocks
  (draft.keyPoints || []).forEach((kp) => {
    const kpTitle = kp.title.trim();
    const kpContent = kp.content.trim();
    if (kpTitle && kpContent) {
      const front = kpTitle.endsWith('?')
        ? kpTitle
        : `Trình bày kiến thức trọng tâm: ${kpTitle}?`;
      pushCard(front, kpContent);
    }
  });

  // 3. Generate overview card from lesson summary
  if (title && draft.summary.trim()) {
    pushCard(
      `Kiến thức trọng tâm của bài "${title}" (${subjectLabel} · Lớp ${draft.grade}) là gì?`,
      draft.summary.trim()
    );
  }

  // 3. Generate card from Virtual Lab instructions if enabled
  if (draft.virtualLab.enabled && draft.virtualLab.instructions.trim()) {
    const labName = draft.virtualLab.title.trim() || 'thí nghiệm ảo';
    pushCard(
      `Nhiệm vụ cần thực hiện trong ${labName} của bài "${title || 'học này'}" là gì?`,
      draft.virtualLab.instructions.trim()
    );
  }

  // 4. Generate card from Home Practice Guide steps if video enabled
  const validSteps = draft.experimentVideo.homeGuideSteps.map((s) => s.trim()).filter(Boolean);
  if (draft.experimentVideo.enabled && validSteps.length > 0) {
    const videoTitle = draft.experimentVideo.title.trim() || title || 'bài học';
    pushCard(
      `Nêu các bước thực hành thí nghiệm "${videoTitle}"?`,
      validSteps.map((step, i) => `Bước ${i + 1}: ${step}`).join('\n')
    );
  }

  // 5. Fallback card if teacher only entered title & mindmap image / basic info
  if (cards.length === 0 && title) {
    const fallbackBack = draft.mindmap.imageCaption?.trim()
      ? draft.mindmap.imageCaption.trim()
      : `Bài học thuộc chủ đề "${subjectLabel}" — Lớp ${draft.grade}.`;
    pushCard(`Bài "${title}" thuộc chủ đề và khối lớp nào trong KHTN?`, fallbackBack);
  }

  return cards;
}
