import { SubmissionFileType } from '../types';

export interface ParsedVideoSource {
  kind: 'youtube' | 'video' | 'iframe' | 'invalid';
  embedUrl: string;
  originalUrl: string;
}

export function parseVideoEmbedUrl(rawUrl: string): ParsedVideoSource {
  const url = rawUrl.trim();
  if (!url) {
    return { kind: 'invalid', embedUrl: '', originalUrl: '' };
  }

  // Direct HTML5 video files or uploaded data URLs
  if (
    url.startsWith('data:video/') ||
    url.startsWith('blob:') ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)
  ) {
    return { kind: 'video', embedUrl: url, originalUrl: url };
  }

  // YouTube watch, short, share, or embed URLs
  const ytPatterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of ytPatterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${match[1]}?rel=0`,
        originalUrl: url,
      };
    }
  }

  // Vimeo support
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      kind: 'iframe',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      originalUrl: url,
    };
  }

  // Fallback for valid https iframe URLs
  if (/^https?:\/\//i.test(url)) {
    return { kind: 'iframe', embedUrl: url, originalUrl: url };
  }

  return { kind: 'invalid', embedUrl: '', originalUrl: url };
}

export function detectFileCategory(fileName: string, mimeType = ''): SubmissionFileType {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/.test(lower)) {
    return 'image';
  }
  if (mimeType.startsWith('video/') || /\.(mp4|webm|ogg|mov|m4v)$/.test(lower)) {
    return 'video';
  }
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
    return 'pdf';
  }
  return 'document';
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readFileAsDataUrl(file: File): Promise<{ dataUrl: string; isSessionOnly: boolean }> {
  return new Promise((resolve, reject) => {
    // Keep LocalStorage safe: files over 2.5 MB use session ObjectURL so UI works smoothly without exceeding quota
    if (file.size > 2.5 * 1024 * 1024) {
      const objectUrl = URL.createObjectURL(file);
      resolve({ dataUrl: objectUrl, isSessionOnly: true });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve({ dataUrl: reader.result, isSessionOnly: false });
      } else {
        reject(new Error('Không thể đọc dữ liệu tệp.'));
      }
    };
    reader.onerror = () => reject(new Error('Lỗi khi đọc tệp từ thiết bị.'));
    reader.readAsDataURL(file);
  });
}

export function formatDateVi(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const date = new Date(isoOrDate.includes('T') ? isoOrDate : `${isoOrDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeVi(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function isDueDateOverdue(dueDate: string): boolean {
  if (!dueDate) return false;
  const endOfDue = new Date(`${dueDate}T23:59:59`);
  return endOfDue.getTime() < Date.now();
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
