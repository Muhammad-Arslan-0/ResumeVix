'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Copy,
  FilePlus2,
  Loader2,
  LogOut,
  Trash2,
} from 'lucide-react';
import { useResumeStore } from '@/store/useResumeStore';
import { useCloudAutoSave } from '@/hooks/useCloudAutoSave';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { AuthGate } from '@/components/auth/AuthGate';
import { ResumeThumbnail } from '@/components/preview/ResumeThumbnail';
import { getTemplateMeta } from '@/templates/registry';
import {
  CloudResumeRecord,
  createCloudResume,
  deleteCloudResume,
  listCloudResumes,
} from '@/lib/sync/resumes';

export default function DashboardPage() {
  useCloudAutoSave();

  const router = useRouter();
  const authUser = useResumeStore((s) => s.authUser);
  const authChecking = useResumeStore((s) => s.authChecking);
  const resume = useResumeStore((s) => s.resume);
  const template = useResumeStore((s) => s.template);
  const loadCloudResume = useResumeStore((s) => s.loadCloudResume);

  const [cloudResumes, setCloudResumes] = useState<CloudResumeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CloudResumeRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refreshCloud = async (silent = false) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !authUser) return;
    if (!silent) setLoading(true);
    try {
      const list = await listCloudResumes(supabase, authUser.id);
      setCloudResumes(list);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!authUser?.id) return;
    refreshCloud(cloudResumes.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.id]);

  const handleDuplicate = async (item: CloudResumeRecord) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !authUser) return;
    await createCloudResume(
      supabase,
      authUser.id,
      { ...item.resume_data, title: `${item.title} (Copy)` },
      item.template_config,
      `${item.title} (Copy)`
    );
    await refreshCloud();
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setDeleting(true);
    try {
      await deleteCloudResume(supabase, pendingDelete.id);
      setPendingDelete(null);
      await refreshCloud(true);
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!pendingDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        setPendingDelete(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [pendingDelete, deleting]);

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
      </div>
    );
  }

  if (isSupabaseConfigured() && !authUser) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6 sm:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/icon.png"
              alt="ResumeVix"
              className="w-9 h-9 rounded-xl object-cover shadow-sm"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight">My Resumes & CVs</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {authUser ? `Signed in as ${authUser.email}` : 'Guest Mode (Local Draft)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>New Resume</span>
            </Link>
            {authUser && (
              <button
                type="button"
                onClick={async () => {
                  const sb = getSupabaseBrowserClient();
                  if (sb) await sb.auth.signOut();
                  router.replace('/');
                }}
                title="Sign Out"
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {!authUser ? (
          <div className="max-w-xs rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
            <Link
              href="/"
              className="group relative block p-3 bg-slate-100/80 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800"
            >
              <div className="max-w-[150px] mx-auto">
                <ResumeThumbnail resume={resume} template={template} />
              </div>
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 group-hover:bg-slate-900/15 transition">
                <span className="opacity-0 group-hover:opacity-100 transition px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium shadow">
                  Open in Editor
                </span>
              </span>
            </Link>
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-sm line-clamp-1">{resume.title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Template: {getTemplateMeta(template.templateId).name} • Local Draft
                </p>
              </div>
              <Link
                href="/"
                className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline shrink-0"
              >
                Open
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500 gap-2 text-xs">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading cloud resumes...</span>
          </div>
        ) : cloudResumes.length === 0 ? (
          <div className="p-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center space-y-3">
            <h2 className="font-semibold text-sm">No saved resumes yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Create your first ATS resume or academic CV from 21+ customizable templates.
            </p>
            <div>
              <Link
                href="/create"
                className="inline-flex items-center gap-1.5 text-xs font-medium px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Create Your First Resume</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {cloudResumes.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <button
                  type="button"
                  onClick={() => {
                    loadCloudResume(item.id, item.resume_data, item.template_config);
                    router.push('/');
                  }}
                  aria-label={`Open ${item.title} in editor`}
                  className="group relative w-full p-3 bg-slate-100/80 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 text-left cursor-pointer"
                >
                  <div className="max-w-[150px] mx-auto">
                    <ResumeThumbnail
                      resume={item.resume_data}
                      template={item.template_config}
                    />
                  </div>
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 group-hover:bg-slate-900/15 transition">
                    <span className="opacity-0 group-hover:opacity-100 transition px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium shadow">
                      Open Editor
                    </span>
                  </span>
                </button>

                <div className="p-4 flex flex-col gap-3">
                  <div>
                    <h2 className="font-semibold text-sm line-clamp-1">{item.title}</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Template:{' '}
                      <span className="font-medium">
                        {getTemplateMeta(item.template_id).name}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Updated {new Date(item.updated_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      loadCloudResume(item.id, item.resume_data, item.template_config);
                      router.push('/');
                    }}
                    className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline"
                  >
                    Open Editor
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDuplicate(item)}
                      title="Duplicate"
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      title="Delete"
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-resume-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => {
            if (!deleting) setPendingDelete(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="delete-resume-title"
                  className="text-sm font-semibold text-slate-900 dark:text-white"
                >
                  Delete Resume?
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Are you sure you want to delete{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {pendingDelete.title}
                  </span>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-medium transition"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
