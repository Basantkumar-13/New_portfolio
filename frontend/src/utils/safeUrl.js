/**
 * Validates external URLs before placing them into anchor `href` attributes.
 * Blocks `javascript:`, `data:`, and other non-HTTP(S) schemes.
 */
export function toSafeExternalUrl(url, { allowHttp = false, allowMailto = false } = {}) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (allowMailto && trimmed.toLowerCase().startsWith('mailto:')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || (allowHttp && protocol === 'http:')) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
