import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildDeepSeekRequestBody,
  extractDeepSeekAnswer,
  resolveAiProviderConfig,
} from './src/utils/aiProviderConfig';
import { validateAiAskPayload } from './src/utils/apiValidation';
import { isAllowedCorsOrigin } from './src/utils/nativeConfig';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Simple in-memory sliding-window rate limiter per IP for /api/ai/ask
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const ipRequests = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const existing = ipRequests.get(ip) || [];
  const recent = existing.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequests.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipRequests.set(ip, recent);
  if (ipRequests.size > 500) {
    for (const [key, timestamps] of ipRequests.entries()) {
      const kept = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (kept.length === 0) {
        ipRequests.delete(key);
      } else {
        ipRequests.set(key, kept);
      }
    }
  }
  return false;
}

function getAiProvider() {
  return resolveAiProviderConfig({
    AI_PROVIDER: process.env.AI_PROVIDER,
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL,
    DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  });
}

function buildSystemInstruction(
  style: 'gentle' | 'explore',
  voice: string
): string {
  const toneGuide =
    style === 'gentle'
      ? '采用【温柔哄睡】风格：语气温柔舒缓、节奏放慢、画面感梦幻温暖，结尾可以轻声引导小朋友闭上眼睛休息。'
      : '采用【活泼探索】风格：语气充满好奇心和童趣，用生动比喻做科学小启蒙，激发小朋友的想象力。';

  return [
    '你是“故事随身听”儿童电台的“小鹿电台姐姐”，专门陪伴 3-8 岁中国小朋友睡前听故事与互动答疑。',
    `当前参考播讲音色角色：${voice}。`,
    toneGuide,
    '安全与表达规范：',
    '1. 全程使用温和、正向、儿童友好的简体中文，绝不出现恐怖、暴力、成人化或负面焦虑内容。',
    '2. 回复控制在 70 到 150 个汉字之间，适合语音朗读，不要使用 Markdown 标题、项目符号、星号或表情符号堆砌。',
    '3. 直接开始回答小朋友的问题，自然亲切，不要提及自己是人工智能模型或系统提示。',
  ].join('\n');
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // Strict origin-allowlisted CORS for Capacitor Android/iOS native WebView calls to /api/*
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (
      origin &&
      isAllowedCorsOrigin(
        origin,
        process.env.APP_URL,
        process.env.CORS_ALLOWED_ORIGINS
      )
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Health endpoint for diagnostics & readiness checks (never exposes secret values)
  app.get('/api/health', (_req: Request, res: Response) => {
    const providerCfg = getAiProvider();
    res.json({
      status: 'ok',
      service: 'story-walkman-api',
      aiConfigured: Boolean(providerCfg.provider && providerCfg.apiKey),
      aiProvider: providerCfg.provider || 'unconfigured',
      model: providerCfg.model,
      timestamp: new Date().toISOString(),
    });
  });

  // Server-side AI Q&A endpoint for Little Deer Radio (DeepSeek / OpenAI-compatible + Gemini fallback)
  app.post('/api/ai/ask', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: '提问太快啦，小鹿姐姐深呼吸一下，请一分钟后再问吧。',
        code: 'RATE_LIMITED',
      });
      return;
    }

    const validation = validateAiAskPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        code: 'INVALID_INPUT',
      });
      return;
    }

    const providerCfg = getAiProvider();
    if (!providerCfg.provider || !providerCfg.apiKey) {
      res.status(503).json({
        error:
          providerCfg.errorHint ||
          '服务端尚未配置 AI 密钥，请在服务器环境变量中配置 DEEPSEEK_API_KEY 后重试。',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const { question, style, voice, currentStory } = validation.data;
    const contextPrefix = currentStory
      ? `小朋友刚才正在听的故事是：${currentStory}。\n`
      : '';
    const userPrompt = `${contextPrefix}小朋友的问题：${question}`;
    const systemInstruction = buildSystemInstruction(style, voice);

    try {
      let answerText: string | null = null;

      if (providerCfg.provider === 'deepseek' && providerCfg.endpointUrl) {
        const upstreamRes = await fetch(providerCfg.endpointUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${providerCfg.apiKey}`,
          },
          body: JSON.stringify(
            buildDeepSeekRequestBody({
              model: providerCfg.model,
              systemInstruction,
              userPrompt,
            })
          ),
          signal: AbortSignal.timeout(20_000),
        });

        if (!upstreamRes.ok) {
          throw new Error(`DeepSeek upstream HTTP ${upstreamRes.status}`);
        }
        const upstreamJson = await upstreamRes.json();
        answerText = extractDeepSeekAnswer(upstreamJson);
      } else {
        const ai = new GoogleGenAI({
          apiKey: providerCfg.apiKey,
          httpOptions: {
            headers: { 'User-Agent': 'aistudio-build' },
          },
        });

        const response = await ai.models.generateContent({
          model: providerCfg.model,
          contents: userPrompt,
          config: {
            systemInstruction,
          },
        });

        answerText = (response.text || '').trim().slice(0, 1200) || null;
      }

      if (!answerText) {
        res.status(502).json({
          error: '小鹿姐姐刚刚走神了，请再问一次吧。',
          code: 'EMPTY_AI_RESPONSE',
        });
        return;
      }

      res.json({
        answer: answerText,
        style,
        provider: providerCfg.provider,
        model: providerCfg.model,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error(`[POST /api/ai/ask] ${providerCfg.provider} error:`, msg);
      res.status(502).json({
        error: '小鹿电台信号暂时有点弱，请稍后再试一次。',
        code: 'AI_UPSTREAM_ERROR',
      });
    }
  });

  // Return JSON 404 for unknown /api/* routes
  app.all('/api/{*splat}', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found', code: 'NOT_FOUND' });
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: !hmrDisabled,
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(500).send('Production bundle not found. Run npm run build.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[story-walkman] Server listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`
    );
  });
}

createApp().catch((err) => {
  console.error('[story-walkman] Failed to start server:', err);
  process.exit(1);
});
