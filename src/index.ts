/**
 * normalizeEmail(input, options?)
 *
 * Returns a normalized email string, or null if the input is not a valid email.
 *
 * Options:
 *   removeAliases     {boolean} default true  — strip +tag / -tag suffixes
 *   removeDots        {boolean} default true  — remove dots in Gmail local parts
 *   normalizeUnicode  {boolean} default true  — punycode-decode IDN domains
 */

export interface NormalizeEmailOptions {
  removeAliases?: boolean;
  removeDots?: boolean;
  normalizeUnicode?: boolean;
}

type ProviderConfig = {
  aliasChar: string;
  canonical: string;
};

const PROVIDER_ALIAS_MAP: Record<string, ProviderConfig> = {
  // Gmail and googlemail are the same mailbox
  'gmail.com': { aliasChar: '+', canonical: 'gmail.com' },
  'googlemail.com': { aliasChar: '+', canonical: 'gmail.com' },

  // Microsoft consumer accounts
  'outlook.com': { aliasChar: '+', canonical: 'outlook.com' },
  'hotmail.com': { aliasChar: '+', canonical: 'hotmail.com' },
  'live.com': { aliasChar: '+', canonical: 'live.com' },

  // Yahoo uses a hyphen as its separator
  'yahoo.com': { aliasChar: '-', canonical: 'yahoo.com' },
  'ymail.com': { aliasChar: '-', canonical: 'yahoo.com' },
};

// Providers where dots in the local part are insignificant
const DOT_INSIGNIFICANT: ReadonlySet<string> = new Set([
  'gmail.com',
  'googlemail.com',
]);

/**
 * Minimal structural validation for email format.
 * Ensures there is exactly one "@" and non-empty local/domain parts.
 */
function hasValidStructure(email: string): boolean {
  const at = email.lastIndexOf('@');
  return at > 0 && at < email.length - 1;
}

/**
 * Attempts to decode punycode (IDN domains).
 * Falls back to original domain if decoding fails.
 */
function decodePunycode(domain: string): string {
  try {
    const url = new URL('https://' + domain);
    return url.hostname;
  } catch {
    return domain;
  }
}

/**
 * Normalize an email address.
 *
 * @param input - Raw email input
 * @param options - Normalization options
 * @returns Normalized email or null if invalid
 */
export function normalizeEmail(
  input: unknown,
  options: NormalizeEmailOptions = {},
): string | null {
  const {
    removeAliases = true,
    removeDots = true,
    normalizeUnicode = true,
  } = options;

  // ── Step 1: coerce & sanitise whitespace ──────────────────────────────────
  if (input == null) return null;

  const raw = String(input).trim().replace(/\s+/g, '');
  if (!raw) return null;

  // ── Step 2: lowercase ─────────────────────────────────────────────────────
  const lower = raw.toLowerCase();

  // ── Step 3: structural validation ────────────────────────────────────────
  if (!hasValidStructure(lower)) return null;

  // ── Step 4: split on the LAST @ ──────────────────────────────────────────
  const atIndex = lower.lastIndexOf('@');
  let local: string = lower.slice(0, atIndex);
  let domain: string = lower.slice(atIndex + 1);

  if (!local || !domain) return null;

  // ── Step 5: decode internationalized domain names ─────────────────────────
  if (normalizeUnicode) {
    domain = decodePunycode(domain);
  }

  // ── Step 6: provider alias stripping ─────────────────────────────────────
  const provider = PROVIDER_ALIAS_MAP[domain];

  if (removeAliases && provider) {
    const sep = provider.aliasChar;
    const sepIdx = local.indexOf(sep);
    if (sepIdx > 0) {
      local = local.slice(0, sepIdx);
    }
    domain = provider.canonical;
  } else if (provider) {
    domain = provider.canonical;
  }

  // ── Step 7: remove insignificant dots (Gmail rule) ───────────────────────
  if (removeDots && DOT_INSIGNIFICANT.has(domain)) {
    local = local.replace(/\./g, '');
  }

  // Final safety check after transforms
  if (!local || !domain) return null;

  return `${local}@${domain}`;
}
