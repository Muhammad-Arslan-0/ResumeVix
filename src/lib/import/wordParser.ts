import { AIConfig, ResumeData } from '@/types';
import { ImportProgressCallback, parseExtractedResumeText } from './pdfParser';

/**
 * Extracts text and hyperlinks from a Word (.docx) file using mammoth
 * and parses it into structured ResumeData.
 */
export async function parseWordToResumeData(
  file: File,
  aiConfig: AIConfig,
  onProgress?: ImportProgressCallback
): Promise<{ data: ResumeData; usedAI: boolean }> {
  if (file.name.toLowerCase().endsWith('.doc')) {
    throw new Error(
      'Legacy .doc format is not supported in browser. Please save as .docx or PDF first.'
    );
  }

  onProgress?.(15, 'Loading Word document parser...');
  const mammoth = await import('mammoth');

  onProgress?.(30, 'Reading Word (.docx) file...');
  const arrayBuffer = await file.arrayBuffer();

  onProgress?.(45, 'Extracting text & embedded links...');
  const [rawResult, htmlResult] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer }),
    mammoth.convertToHtml({ arrayBuffer }).catch(() => ({ value: '' })),
  ]);

  const rawText = rawResult.value?.trim() || '';
  if (!rawText || rawText.length < 20) {
    throw new Error('Could not extract readable text from this Word document.');
  }

  const linkSet = new Set<string>();
  const hrefRegex = /href="([^"]+)"/gi;
  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(htmlResult.value || '')) !== null) {
    const href = match[1]?.trim();
    if (href && !href.startsWith('#')) {
      linkSet.add(href);
    }
  }

  const result = await parseExtractedResumeText(
    rawText,
    Array.from(linkSet),
    aiConfig,
    onProgress
  );
  onProgress?.(100, 'CV imported successfully!');
  return result;
}
