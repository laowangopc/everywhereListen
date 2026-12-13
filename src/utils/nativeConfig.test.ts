import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isAllowedCorsOrigin,
  normalizeApiBaseUrl,
  resolveApiUrl,
  resolveBackButtonAction,
  sanitizeNativeFilename,
} from './nativeConfig';

test('normalizeApiBaseUrl validates schemes and trims trailing slashes', () => {
  assert.equal(
    normalizeApiBaseUrl('https://story.example.com///'),
    'https://story.example.com'
  );
  assert.equal(
    normalizeApiBaseUrl('https://story.example.com/app/'),
    'https://story.example.com/app'
  );
  assert.equal(normalizeApiBaseUrl('javascript:alert(1)'), null);
  assert.equal(normalizeApiBaseUrl('MY_API_BASE_URL'), null);
  assert.equal(normalizeApiBaseUrl('   '), null);
});

test('resolveApiUrl uses same-origin path on web and configured server URL on native', () => {
  const webDefault = resolveApiUrl('/api/ai/ask', undefined, false);
  assert.deepEqual(webDefault, {
    url: '/api/ai/ask',
    isCrossOrigin: false,
    missingNativeBaseUrl: false,
  });

  const nativeConfigured = resolveApiUrl(
    'api/ai/ask',
    'https://radio.example.com/',
    true
  );
  assert.deepEqual(nativeConfigured, {
    url: 'https://radio.example.com/api/ai/ask',
    isCrossOrigin: true,
    missingNativeBaseUrl: false,
  });

  const nativeUnconfigured = resolveApiUrl('/api/ai/ask', '', true);
  assert.equal(nativeUnconfigured.missingNativeBaseUrl, true);
  assert.equal(nativeUnconfigured.url, '/api/ai/ask');
});

test('isAllowedCorsOrigin strictly allowlists Capacitor origins and configured origins', () => {
  assert.equal(isAllowedCorsOrigin('https://localhost'), true);
  assert.equal(isAllowedCorsOrigin('capacitor://localhost'), true);
  assert.equal(isAllowedCorsOrigin('http://localhost:3000'), true);
  assert.equal(
    isAllowedCorsOrigin(
      'https://my-walkman.run.app',
      'https://my-walkman.run.app/some-path'
    ),
    true
  );
  assert.equal(
    isAllowedCorsOrigin(
      'https://extra.example.com',
      undefined,
      'https://other.example.com, https://extra.example.com/'
    ),
    true
  );
  assert.equal(isAllowedCorsOrigin('https://evil.example.com'), false);
  assert.equal(isAllowedCorsOrigin('https://localhost.evil.com'), false);
  assert.equal(isAllowedCorsOrigin(undefined), false);
});

test('sanitizeNativeFilename removes path separators and traversal dots', () => {
  assert.equal(
    sanitizeNativeFilename('../../secret/报告:2026.png'),
    'secret_报告2026.png'
  );
  assert.equal(sanitizeNativeFilename('   '), 'story_walkman_report.png');
});

test('resolveBackButtonAction follows Android modal, subview, and minimize priority', () => {
  assert.equal(
    resolveBackButtonAction({
      sleepScreenOff: true,
      monthlyReportOpen: true,
      activeModal: 'modal-share',
      currentView: 'view-profile',
    }),
    'wake-sleep-screen'
  );
  assert.equal(
    resolveBackButtonAction({
      sleepScreenOff: false,
      monthlyReportOpen: true,
      activeModal: null,
      currentView: 'view-profile',
    }),
    'close-monthly-report'
  );
  assert.equal(
    resolveBackButtonAction({
      sleepScreenOff: false,
      monthlyReportOpen: false,
      activeModal: 'modal-sleep-tip',
      currentView: 'view-detail',
    }),
    'close-modal'
  );
  assert.equal(
    resolveBackButtonAction({
      sleepScreenOff: false,
      monthlyReportOpen: false,
      activeModal: null,
      currentView: 'view-timer',
    }),
    'go-back'
  );
  assert.equal(
    resolveBackButtonAction({
      sleepScreenOff: false,
      monthlyReportOpen: false,
      activeModal: null,
      currentView: 'view-shelf',
    }),
    'go-player'
  );
  assert.equal(
    resolveBackButtonAction({
      sleepScreenOff: false,
      monthlyReportOpen: false,
      activeModal: null,
      currentView: 'view-player',
    }),
    'minimize-app'
  );
});
