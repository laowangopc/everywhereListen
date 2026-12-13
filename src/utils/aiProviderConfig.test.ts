import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDeepSeekRequestBody,
  DEFAULT_DEEPSEEK_MODEL,
  DEFAULT_GEMINI_MODEL,
  extractDeepSeekAnswer,
  normalizeDeepSeekBaseUrl,
  resolveAiProviderConfig,
} from './aiProviderConfig';

test('normalizeDeepSeekBaseUrl enforces HTTPS, trims suffix, and blocks private/loopback hosts', () => {
  assert.equal(
    normalizeDeepSeekBaseUrl('https://api.deepseek.com/'),
    'https://api.deepseek.com'
  );
  assert.equal(
    normalizeDeepSeekBaseUrl('https://api.deepseek.com/v1/chat/completions'),
    'https://api.deepseek.com/v1'
  );
  assert.equal(normalizeDeepSeekBaseUrl('http://api.deepseek.com'), null);
  assert.equal(normalizeDeepSeekBaseUrl('https://127.0.0.1:8080'), null);
  assert.equal(normalizeDeepSeekBaseUrl('https://169.254.169.254/latest'), null);
  assert.equal(normalizeDeepSeekBaseUrl('https://192.168.1.5'), null);
  assert.equal(normalizeDeepSeekBaseUrl('https://localhost/v1'), null);
});

test('resolveAiProviderConfig prioritizes DeepSeek in auto mode when DEEPSEEK_API_KEY is set', () => {
  const cfg = resolveAiProviderConfig({
    DEEPSEEK_API_KEY: 'sk-live-deepseek-test',
    GEMINI_API_KEY: 'gemini-test-key',
  });
  assert.equal(cfg.provider, 'deepseek');
  assert.equal(cfg.model, DEFAULT_DEEPSEEK_MODEL);
  assert.equal(cfg.endpointUrl, 'https://api.deepseek.com/chat/completions');
  assert.equal(cfg.errorHint, null);
});

test('resolveAiProviderConfig falls back to Gemini when only GEMINI_API_KEY is set and respects explicit AI_PROVIDER', () => {
  const autoGemini = resolveAiProviderConfig({
    DEEPSEEK_API_KEY: 'MY_DEEPSEEK_API_KEY',
    GEMINI_API_KEY: 'gemini-real-key',
  });
  assert.equal(autoGemini.provider, 'gemini');
  assert.equal(autoGemini.model, DEFAULT_GEMINI_MODEL);

  const forcedDeepSeekMissing = resolveAiProviderConfig({
    AI_PROVIDER: 'deepseek',
    GEMINI_API_KEY: 'gemini-real-key',
  });
  assert.equal(forcedDeepSeekMissing.provider, null);
  assert.ok(forcedDeepSeekMissing.errorHint?.includes('DEEPSEEK_API_KEY'));
});

test('buildDeepSeekRequestBody and extractDeepSeekAnswer construct and parse OpenAI-compatible payloads', () => {
  const body = buildDeepSeekRequestBody({
    model: 'deepseek-chat',
    systemInstruction: '你是小鹿电台姐姐',
    userPrompt: '星星为什么会眨眼睛？',
  });
  assert.equal(body.model, 'deepseek-chat');
  assert.equal(body.messages.length, 2);
  assert.equal(body.messages[0].role, 'system');
  assert.equal(body.stream, false);

  const text = extractDeepSeekAnswer({
    choices: [{ message: { content: '  因为大气层像温柔的透明被子在轻轻晃动呀。  ' } }],
  });
  assert.equal(text, '因为大气层像温柔的透明被子在轻轻晃动呀。');
  assert.equal(extractDeepSeekAnswer({ choices: [] }), null);
});
