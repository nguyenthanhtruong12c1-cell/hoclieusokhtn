import { Download, FileText, Film, Image as ImageIcon, Maximize2, Minimize2 } from 'lucide-react';
import { useState } from 'react';
import { SubmissionFileType } from '../../types';
import { formatFileSize } from '../../utils/media';
import { SafeImage } from '../common/SafeImage';

interface SubmissionPreviewProps {
  fileName: string;
  fileType: SubmissionFileType;
  fileSize: number;
  fileDataUrl: string;
}

export function SubmissionPreview({
  fileName,
  fileType,
  fileSize,
  fileDataUrl,
}: SubmissionPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      {/* File Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {fileType === 'image' ? (
            <ImageIcon className="h-4 w-4 shrink-0 text-sky-600" />
          ) : fileType === 'video' ? (
            <Film className="h-4 w-4 shrink-0 text-teal-600" />
          ) : (
            <FileText className="h-4 w-4 shrink-0 text-slate-600" />
          )}
          <span className="truncate text-xs font-medium text-slate-800">{fileName}</span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
            · {formatFileSize(fileSize)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {fileType === 'image' && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {expanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Phóng lớn</span>
                </>
              )}
            </button>
          )}
          <a
            href={fileDataUrl}
            download={fileName}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tải về</span>
          </a>
        </div>
      </div>

      {/* Preview Body */}
      <div className="p-3">
        {fileType === 'image' && (
          <div className={`overflow-hidden rounded-lg bg-white ${expanded ? '' : 'max-h-[340px]'}`}>
            <SafeImage
              src={fileDataUrl}
              alt={`Bài làm học sinh: ${fileName}`}
              className={`mx-auto w-full object-contain ${expanded ? 'max-h-[680px]' : 'max-h-[340px]'}`}
              fallbackTitle={fileName}
            />
          </div>
        )}

        {fileType === 'video' && (
          <video
            src={fileDataUrl}
            controls
            className="max-h-[360px] w-full rounded-lg bg-slate-950"
          >
            Trình duyệt của bạn không hỗ trợ phát trực tiếp video này.
          </video>
        )}

        {fileType === 'pdf' && (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <iframe
              src={fileDataUrl}
              title={`Xem trước PDF ${fileName}`}
              className="h-[380px] w-full"
            />
          </div>
        )}

        {fileType === 'document' && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-6 py-8 text-center">
            <FileText className="h-10 w-10 text-sky-600" />
            <p className="mt-2.5 text-sm font-semibold text-slate-900">{fileName}</p>
            <p className="mt-1 text-xs text-slate-500">
              Tệp tài liệu Word/Văn bản ({formatFileSize(fileSize)}). Bấm nút Tải về ở góc trên để
              mở đọc trực tiếp trên máy tính.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
