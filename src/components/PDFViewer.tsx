import React from 'react';
import { FileText } from 'lucide-react';

export const PDFViewer: React.FC<{ url?: string }> = ({ url }) => {
  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl border border-slate-300 bg-white dark:border-slate-700">
      {url ? (
        <iframe title="pdf" src={url} className="h-full w-full" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-slate-400 dark:text-slate-500">
          <div className="flex flex-col items-center gap-1 text-xs">
            <FileText className="h-6 w-6" />
            <span>No PDF URL</span>
          </div>
        </div>
      )}
    </div>
  );
};
