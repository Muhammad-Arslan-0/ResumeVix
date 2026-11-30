import { ResumeData, TemplateConfig } from '@/types';

export interface SharePayload {
  v: 1;
  resume: ResumeData;
  template: TemplateConfig;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encodeSharePayload(
  resume: ResumeData,
  template: TemplateConfig
): Promise<string> {
  // Strip large/unnecessary fields? Keep photoUrl only if compact, everything else preserved
  const payload: SharePayload = { v: 1, resume, template };
  const json = JSON.stringify(payload);
  const rawBytes = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    await writer.write(rawBytes);
    await writer.close();
    const compressed = await new Response(cs.readable).arrayBuffer();
    return `gz.${toBase64Url(new Uint8Array(compressed))}`;
  }

  return `raw.${toBase64Url(rawBytes)}`;
}

export async function decodeSharePayload(
  encoded: string
): Promise<{ resume: ResumeData; template: TemplateConfig }> {
  const trimmed = encoded.trim();
  const isGzip = trimmed.startsWith('gz.');
  const b64 = trimmed.replace(/^(gz|raw)\./, '');
  const bytes = fromBase64Url(b64);

  let jsonStr: string;
  if (isGzip) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Your browser does not support compressed share links.');
    }
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    await writer.write(bytes as unknown as BufferSource);
    await writer.close();
    const decompressed = await new Response(ds.readable).arrayBuffer();
    jsonStr = new TextDecoder().decode(decompressed);
  } else {
    jsonStr = new TextDecoder().decode(bytes);
  }

  const parsed = JSON.parse(jsonStr) as SharePayload;
  if (!parsed?.resume || !parsed?.template) {
    throw new Error('Invalid share link data.');
  }
  return { resume: parsed.resume, template: parsed.template };
}

export async function buildShareUrl(
  resume: ResumeData,
  template: TemplateConfig
): Promise<string> {
  const token = await encodeSharePayload(resume, template);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/share#d=${token}`;
}
