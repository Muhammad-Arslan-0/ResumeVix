'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Download, Loader2 } from 'lucide-react';
import { ResumeData, TemplateConfig } from '@/types';
import { decodeSharePayload } from '@/lib/export/share';
import { downloadResumePdf } from '@/lib/export/pdf';
import { UnifiedTemplateRenderer } from '@/templates/UnifiedTemplateRenderer';
import { buildGoogleFontsHref } from '@/lib/fonts';

export default function SharedResumePage() {
  const [data, setData] = useState<{ resume: ResumeData; template: TemplateConfig } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const hash = window.location.hash;
        const search = window.location.search;
        const hashMatch = hash.match(/d=([^&]+)/);
        const queryToken = new URLSearchParams(search).get('d');
        const token = hashMatch?.[1] || queryToken;
        if (!token) {
          throw new Error('No shared resume data found in this link.');
        }
        const decoded = await decodeSharePayload(decodeURIComponent(token));
        setData(decoded);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to open shared resume.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-3 shadow-sm">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <h1 className="text-sm font-semibold text-slate-900">Invalid or Broken Share Link</h1>
          <p className="text-xs text-slate-500">{error}</p>
          <Link
            href="/"
            className="inline-block px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-medium"
          >
            Go to ResumeVix
          </Link>
        </div>
      </div>
    );
  }

  const { resume, template } = data;
  const fontsHref = buildGoogleFontsHref(
    [
      template.style.fontFamily,
      template.style.headingFontFamily,
      template.style.nameFontFamily,
    ].filter((f): f is string => Boolean(f))
  );

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await downloadResumePdf(
        template.pageSize,
        `${resume.profile.fullName || 'ResumeVix'}_CV`,
        {
          xMm: template.style.marginXMm ?? template.style.marginMm,
          yMm: template.style.marginYMm ?? template.style.marginMm,
        }
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-200/80 flex flex-col">
      {fontsHref && <link rel="stylesheet" href={fontsHref} />}

      <header className="no-print h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src="/icon.png" alt="ResumeVix" className="w-7 h-7 rounded-lg object-cover" />
          <div className="min-w-0">
            <h1 className="text-xs font-semibold text-slate-900 truncate">
              {resume.profile.fullName || resume.title || 'Shared Resume'}
            </h1>
            <p className="text-[11px] text-slate-500 truncate">Read-only Shared Preview</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-medium transition"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{exporting ? 'Exporting...' : 'Download PDF'}</span>
          </button>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Create Yours
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center">
        <div data-rv-pdf-page="true" className="bg-white shadow-xl rounded-[2px]">
          <UnifiedTemplateRenderer data={resume} config={template} />
        </div>
      </main>
    </div>
  );
}
