export type AiProviderKind = 'deepseek' | 'gemini';
export type AiProviderPreference = 'auto' | AiProviderKind;

export const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com';
export const DEFAULT_DEEPSEEK_MODEL = 'deepseek-chat';
export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

const PLACEHOLDER_SECRETS = new Set([
  'MY_GEMINI_API_KEY',
  'MY_DEEPSEEK_API_KEY',
  'YOUR_DEEPSEEK_API_KEY',
  'sk-xxxxxxxxxxxxxxxx',
]);

export interface AiProviderEnv {
  AI_PROVIDER?: string;
  DEEPSEEK_API_KEY?: string;
  DEEPSEEK_BASE_URL?: string;
  DEEPSEEK_MODEL?: string;
  GEMINI_API_KEY?: string;
}

export interface ResolvedAiProvider {
  provider: AiProviderKind | null;
  apiKey: string | null;
  model: string;
  endpointUrl: string | null;
  errorHint: string | null;
}

function cleanSecret(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || PLACEHOLDER_SECRETS.has(trimmed)) {
    return null;
  }
  return trimmed;
}

function isBlockedPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;
  const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
  if (a === 127 || a === 10 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

/**
 * Validates and normalizes an OpenAI-compatible DeepSeek base URL.
 * Requires HTTPS and blocks loopback/private/metadata IP ranges to guard against SSRF.
 */
export function normalizeDeepSeekBaseUrl(raw?: string): string | null {
  const candidate = raw?.trim() || DEFAULT_DEEPSEEK_BASE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    if (isBlockedPrivateOrLoopbackHost(parsed.hostname)) {
      return null;
    }
    const cleanPath = parsed.pathname
      .replace(/\/chat\/completions\/?$/i, '')
      .replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

export function resolveAiProviderConfig(
  env: AiProviderEnv
): ResolvedAiProvider {
  const prefRaw = (env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const preference: AiProviderPreference =
    prefRaw === 'deepseek' || prefRaw === 'gemini' ? prefRaw : 'auto';

  const deepseekKey = cleanSecret(env.DEEPSEEK_API_KEY);
  const geminiKey = cleanSecret(env.GEMINI_API_KEY);
  const deepseekModel = env.DEEPSEEK_MODEL?.trim() || DEFAULT_DEEPSEEK_MODEL;
  const deepseekBase = normalizeDeepSeekBaseUrl(env.DEEPSEEK_BASE_URL);

  const buildDeepSeek = (): ResolvedAiProvider => {
    if (!deepseekKey) {
      return {
        provider: null,
        apiKey: null,
        model: deepseekModel,
        endpointUrl: null,
        errorHint:
          '服务端尚未配置 DEEPSEEK_API_KEY，请在服务器环境变量中配置后重试。',
      };
    }
    if (!deepseekBase) {
      return {
        provider: null,
        apiKey: null,
        model: deepseekModel,
        endpointUrl: null,
        errorHint:
          'DEEPSEEK_BASE_URL 配置无效，请使用合法的 HTTPS 接口地址（例如 https://api.deepseek.com）。',
      };
    }
    return {
      provider: 'deepseek',
      apiKey: deepseekKey,
      model: deepseekModel,
      endpointUrl: `${deepseekBase}/chat/completions`,
      errorHint: null,
    };
  };

  const buildGemini = (): ResolvedAiProvider => {
    if (!geminiKey) {
      return {
        provider: null,
        apiKey: null,
        model: DEFAULT_GEMINI_MODEL,
        endpointUrl: null,
        errorHint:
          '服务端尚未配置 GEMINI_API_KEY，请在运行环境 Secrets 中配置后重试。',
      };
    }
    return {
      provider: 'gemini',
      apiKey: geminiKey,
      model: DEFAULT_GEMINI_MODEL,
      endpointUrl: null,
      errorHint: null,
    };
  };

  if (preference === 'deepseek') {
    return buildDeepSeek();
  }
  if (preference === 'gemini') {
    return buildGemini();
  }

  // Auto mode: prioritize DeepSeek whenever DEEPSEEK_API_KEY is configured (domestic China friendly),
  // otherwise fall back to Gemini if available.
  if (deepseekKey) {
    return buildDeepSeek();
  }
  if (geminiKey) {
    return buildGemini();
  }
  return {
    provider: null,
    apiKey: null,
    model: deepseekModel,
    endpointUrl: null,
    errorHint:
      '服务端尚未配置 AI 密钥（请配置 DEEPSEEK_API_KEY 或 GEMINI_API_KEY 后重试）。',
  };
}

export function buildDeepSeekRequestBody(params: {
  model: string;
  systemInstruction: string;
  userPrompt: string;
}) {
  return {
    model: params.model,
    messages: [
      { role: 'system', content: params.systemInstruction },
      { role: 'user', content: params.userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 320,
    stream: false,
  };
}

export function extractDeepSeekAnswer(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first = choices[0] as { message?: { content?: unknown } };
  const content = first?.message?.content;
  if (typeof content !== 'string') return null;
  const cleaned = content.trim();
  if (!cleaned) return null;
  return cleaned.slice(0, 1200);
}
