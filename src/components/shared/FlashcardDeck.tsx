import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlashcardItem, FlashcardStatus } from '../../types';
import { FormulaText } from '../common/FormulaText';

interface FlashcardDeckProps {
  cards: FlashcardItem[];
  progress: Record<string, FlashcardStatus>;
  onMarkStatus: (cardId: string, status: FlashcardStatus) => void;
  onResetProgress: () => void;
}

export function FlashcardDeck({
  cards,
  progress,
  onMarkStatus,
  onResetProgress,
}: FlashcardDeckProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'review'>('all');
  const [orderIds, setOrderIds] = useState<string[]>(() => cards.map((c) => c.id));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setOrderIds(cards.map((c) => c.id));
    setCurrentIndex(0);
    setFlipped(false);
  }, [cards]);

  const orderedCards = useMemo(() => {
    const map = new Map(cards.map((c) => [c.id, c]));
    const list = orderIds.map((id) => map.get(id)).filter((c): c is FlashcardItem => Boolean(c));
    if (filterMode === 'review') {
      return list.filter((c) => progress[c.id] !== 'remembered');
    }
    return list;
  }, [cards, orderIds, filterMode, progress]);

  const safeIndex = Math.min(currentIndex, Math.max(0, orderedCards.length - 1));
  const currentCard = orderedCards[safeIndex] || null;

  const rememberedCount = useMemo(
    () => cards.filter((c) => progress[c.id] === 'remembered').length,
    [cards, progress]
  );
  const reviewCount = useMemo(
    () => cards.filter((c) => progress[c.id] === 'review').length,
    [cards, progress]
  );
  const percentage = cards.length > 0 ? Math.round((rememberedCount / cards.length) * 100) : 0;

  const goNext = useCallback(() => {
    if (orderedCards.length <= 1) return;
    setFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % orderedCards.length);
  }, [orderedCards.length]);

  const goPrev = useCallback(() => {
    if (orderedCards.length <= 1) return;
    setFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + orderedCards.length) % orderedCards.length);
  }, [orderedCards.length]);

  const handleShuffle = () => {
    const shuffled = [...orderIds];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setOrderIds(shuffled);
    setCurrentIndex(0);
    setFlipped(false);
  };

  const handleMark = (status: FlashcardStatus) => {
    if (!currentCard) return;
    onMarkStatus(currentCard.id, status);
    setFlipped(false);
    if (orderedCards.length > 1) {
      window.setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % orderedCards.length);
      }, 140);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        goNext();
      } else if (e.code === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  if (cards.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Bài học hiện chưa có thẻ Flashcard nào.
      </div>
    );
  }

  const currentStatus = currentCard ? progress[currentCard.id] : undefined;

  return (
    <div className="space-y-5">
      {/* Progress & Filter Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Tiến độ ghi nhớ bài học</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium tabular-nums text-emerald-700">
                Đã nhớ: {rememberedCount}/{cards.length} ({percentage}%)
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-amber-700">
                Cần ôn lại: {reviewCount}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setCurrentIndex(0);
                  setFlipped(false);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterMode === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả ({cards.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('review');
                  setCurrentIndex(0);
                  setFlipped(false);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filterMode === 'review'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chưa thuộc ({cards.length - rememberedCount})
              </button>
            </div>

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Trộn thẻ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setFilterMode('all');
                setCurrentIndex(0);
                setFlipped(false);
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ôn lại từ đầu</span>
            </button>
          </div>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Main 3D Flashcard Stage */}
      {orderedCards.length === 0 ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-6 py-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h3 className="mt-3 text-lg font-bold text-slate-900">
            Xuất sắc! Bạn đã ghi nhớ toàn bộ {cards.length} thẻ kiến thức
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Bạn có thể chuyển sang chế độ xem tất cả hoặc đặt lại tiến độ để ôn tập thêm một vòng.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setCurrentIndex(0);
            }}
            className="mt-5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Xem lại toàn bộ bộ thẻ
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono font-medium tabular-nums">
              Thẻ {safeIndex + 1} / {orderedCards.length}
            </span>
            <span>
              {currentStatus === 'remembered'
                ? 'Trạng thái: Đã nhớ'
                : currentStatus === 'review'
                  ? 'Trạng thái: Cần ôn lại'
                  : 'Nhấn vào thẻ hoặc phím Space để lật'}
            </span>
          </div>

          {/* 3D Flip Card */}
          <div
            onClick={() => setFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setFlipped((prev) => !prev);
            }}
            aria-label={flipped ? 'Mặt sau đáp án, nhấn để lật về câu hỏi' : 'Mặt trước câu hỏi, nhấn để xem đáp án'}
            className="flashcard-perspective h-[310px] w-full cursor-pointer select-none sm:h-[340px]"
          >
            <div className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}>
              {/* Front Face */}
              <div className="flashcard-face flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-sky-300 sm:p-8">
                <div className="flex items-center justify-between text-xs font-medium text-sky-700">
                  <span>Mặt trước · Câu hỏi</span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    Lật xem đáp án
                  </span>
                </div>
                <div className="flex flex-1 items-center justify-center overflow-y-auto py-4 text-center">
                  <p className="font-display text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">
                    {currentCard ? <FormulaText text={currentCard.front} /> : null}
                  </p>
                </div>
                <div className="text-center text-xs text-slate-400">
                  Nhấn trực tiếp lên thẻ để lật mặt sau
                </div>
              </div>

              {/* Back Face */}
              <div className="flashcard-face flashcard-face-back flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between text-xs font-medium text-emerald-700">
                  <span>Mặt sau · Đáp án &amp; Giải thích</span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <RotateCw className="h-3.5 w-3.5" />
                    Lật lại câu hỏi
                  </span>
                </div>
                <div className="flex flex-1 items-center justify-center overflow-y-auto py-4 text-center">
                  <div className="w-full text-base leading-relaxed text-slate-800 sm:text-lg">
                    {currentCard ? <FormulaText text={currentCard.back} block /> : null}
                  </div>
                </div>
                <div className="text-center text-xs text-emerald-700">
                  Đánh giá mức độ ghi nhớ của bạn ở nút bên dưới
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              disabled={orderedCards.length <= 1}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Thẻ trước</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleMark('review')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  currentStatus === 'review'
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>Cần ôn lại</span>
              </button>

              <button
                type="button"
                onClick={() => handleMark('remembered')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  currentStatus === 'remembered'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Đã nhớ</span>
              </button>
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={orderedCards.length <= 1}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
            >
              <span>Thẻ tiếp</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
