'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ResumeData, TemplateConfig } from '@/types';
import { UnifiedTemplateRenderer } from '@/templates/UnifiedTemplateRenderer';
import { buildGoogleFontsHref } from '@/lib/fonts';

interface ResumeThumbnailProps {
  resume: ResumeData;
  template: TemplateConfig;
}

const MM_TO_PX = 3.7795275591;

/**
 * Renders a crisp, scaled-down preview of the first page only of a resume.
 */
export const ResumeThumbnail: React.FC<ResumeThumbnailProps> = React.memo(
  ({ resume, template }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(0.32);

    const isA4 = template.pageSize === 'A4';
    const pageW = (isA4 ? 210 : 215.9) * MM_TO_PX;
    const pageH = (isA4 ? 297 : 279.4) * MM_TO_PX;

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const update = () => {
        const w = el.clientWidth;
        if (w > 0) {
          setScale(w / pageW);
        }
      };
      update();
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }, [pageW]);

    const fontsHref = buildGoogleFontsHref(
      [
        template.style.fontFamily,
        template.style.headingFontFamily,
        template.style.nameFontFamily,
      ].filter((f): f is string => Boolean(f))
    );

    return (
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden bg-white rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs select-none pointer-events-none"
        style={{ aspectRatio: isA4 ? '210 / 297' : '215.9 / 279.4' }}
      >
        {fontsHref && <link rel="stylesheet" href={fontsHref} />}
        <div
          className="origin-top-left bg-white overflow-hidden"
          style={{
            width: `${pageW}px`,
            height: `${pageH}px`,
            transform: `scale(${scale})`,
          }}
        >
          <UnifiedTemplateRenderer data={resume} config={template} />
        </div>
      </div>
    );
  }
);

ResumeThumbnail.displayName = 'ResumeThumbnail';
