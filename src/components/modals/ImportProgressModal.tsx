'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2 } from 'lucide-react';

export interface ImportProgressState {
  open: boolean;
  fileName: string;
  percent: number;
  status: string;
  error?: string | null;
}

interface ImportProgressModalProps {
  state: ImportProgressState;
  onClose: () => void;
}

export const ImportProgressModal: React.FC<ImportProgressModalProps> = ({
  state,
  onClose,
}) => {
  if (!state.open) return null;

  const isDone = !state.error && state.percent >= 100;
  const hasError = Boolean(state.error);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-progress-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl shrink-0 ${
              hasError
                ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                : isDone
                  ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400'
                  : 'bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400'
            }`}
          >
            {hasError ? (
              <AlertCircle className="w-5 h-5" />
            ) : isDone ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Loader2 className="w-5 h-5 animate-spin" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="import-progress-title"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              {hasError
                ? 'Import Failed'
                : isDone
                  ? 'CV Imported'
                  : 'Importing CV...'}
            </h2>
            {state.fileName && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
                <FileUp className="w-3 h-3 shrink-0" />
                <span className="truncate">{state.fileName}</span>
              </p>
            )}
          </div>
          <span className="text-xs font-mono font-semibold text-teal-600 dark:text-teal-400 shrink-0">
            {Math.round(state.percent)}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                hasError ? 'bg-red-500' : 'bg-teal-600'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, state.percent))}%` }}
            />
          </div>
          <p
            className={`text-xs ${
              hasError
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {hasError ? state.error : state.status}
          </p>
        </div>

        {hasError && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 transition"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
