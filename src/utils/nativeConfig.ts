import type { ModalId, ViewId } from '../types';

export const DEFAULT_NATIVE_ALLOWED_ORIGINS = [
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
] as const;

export interface ResolvedApiEndpoint {
  url: string;
  isCrossOrigin: boolean;
  missingNativeBaseUrl: boolean;
}

/**
 * Normalizes and validates an optional public API base URL (http/https only).
 * Returns null if missing, placeholder, or invalid.
 */
export function normalizeApiBaseUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'MY_API_BASE_URL' || trimmed === 'MY_APP_URL') {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Resolves a backend API path for Web (same-origin) vs Capacitor native APK (configured server origin).
 */
export function resolveApiUrl(
  path: string,
  envBaseUrl?: string,
  isNative = false
): ResolvedApiEndpoint {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const cleanBase = normalizeApiBaseUrl(envBaseUrl);

  if (cleanBase) {
    return {
      url: `${cleanBase}${normalizedPath}`,
      isCrossOrigin: true,
      missingNativeBaseUrl: false,
    };
  }

  return {
    url: normalizedPath,
    isCrossOrigin: false,
    missingNativeBaseUrl: isNative,
  };
}

/**
 * Strict CORS origin allowlist for Capacitor WebView origins + configured deployment origins.
 * Never allows wildcard reflection.
 */
export function isAllowedCorsOrigin(
  origin: string | undefined,
  configuredAppUrl?: string,
  extraOriginsCsv?: string
): boolean {
  if (!origin) return false;
  let normalizedOrigin: string;
  try {
    const parsed = new URL(origin);
    if (
      parsed.protocol !== 'http:' &&
      parsed.protocol !== 'https:' &&
      parsed.protocol !== 'capacitor:' &&
      parsed.protocol !== 'ionic:'
    ) {
      return false;
    }
    normalizedOrigin = `${parsed.protocol}//${parsed.host}`;
  } catch {
    return false;
  }

  const allowed = new Set<string>(DEFAULT_NATIVE_ALLOWED_ORIGINS);

  const addCandidate = (candidate?: string) => {
    const clean = normalizeApiBaseUrl(candidate);
    if (!clean) return;
    try {
      const parsed = new URL(clean);
      allowed.add(parsed.origin);
    } catch {
      // Ignore malformed candidate
    }
  };

  addCandidate(configuredAppUrl);
  if (extraOriginsCsv) {
    extraOriginsCsv.split(',').forEach((entry) => addCandidate(entry));
  }

  return allowed.has(normalizedOrigin);
}

/**
 * Sanitizes filenames passed to Capacitor Filesystem to block path traversal or invalid characters.
 */
export function sanitizeNativeFilename(rawFilename: string): string {
  const base = rawFilename
    .replace(/[/\\]+/g, '_')
    .replace(/\.\.+/g, '_')
    .replace(/[<>:"|?*\u0000-\u001f]/g, '')
    .replace(/_+/g, '_')
    .replace(/^[_.]+/, '')
    .trim();
  if (!base) {
    return 'story_walkman_report.png';
  }
  return base.slice(0, 120);
}

export type BackButtonAction =
  | 'wake-sleep-screen'
  | 'close-monthly-report'
  | 'close-modal'
  | 'go-back'
  | 'go-player'
  | 'minimize-app';

export interface BackButtonContext {
  sleepScreenOff: boolean;
  monthlyReportOpen: boolean;
  activeModal: ModalId | null;
  currentView: ViewId;
}

/**
 * Pure priority router for Android hardware Back button presses.
 */
export function resolveBackButtonAction(
  ctx: BackButtonContext
): BackButtonAction {
  if (ctx.sleepScreenOff) return 'wake-sleep-screen';
  if (ctx.monthlyReportOpen) return 'close-monthly-report';
  if (ctx.activeModal !== null) return 'close-modal';
  if (ctx.currentView === 'view-detail' || ctx.currentView === 'view-timer') {
    return 'go-back';
  }
  if (ctx.currentView !== 'view-player') {
    return 'go-player';
  }
  return 'minimize-app';
}
