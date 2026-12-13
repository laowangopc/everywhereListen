import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_MIXER_TRACKS, MIXER_PRESETS } from '../data/stories';
import {
  buildSoundscapeStatusSummary,
  getRecommendedSceneForTrack,
  mergeStoredMixerTracks,
  STORY_FOLEY_EFFECTS,
} from './soundscapeLogic';

test('mergeStoredMixerTracks preserves saved legacy tracks while appending new ambient channels', () => {
  const legacyStored = [
    { id: 'cricket', active: false, vol: 25 },
    { id: 'rain', active: true, vol: 140 }, // out-of-range vol should clamp to 100
  ];
  const merged = mergeStoredMixerTracks(legacyStored, INITIAL_MIXER_TRACKS);

  assert.equal(merged.length, 8);
  assert.equal(merged.find((t) => t.id === 'cricket')?.active, false);
  assert.equal(merged.find((t) => t.id === 'cricket')?.vol, 25);
  assert.equal(merged.find((t) => t.id === 'rain')?.active, true);
  assert.equal(merged.find((t) => t.id === 'rain')?.vol, 100);
  // New channels fall back cleanly to defaults
  assert.equal(merged.find((t) => t.id === 'ocean')?.active, false);
  assert.equal(merged.find((t) => t.id === 'wind')?.vol, 50);
  assert.equal(merged.find((t) => t.id === 'stream')?.vol, 45);
  assert.equal(merged.find((t) => t.id === 'chime')?.vol, 40);
});

test('getRecommendedSceneForTrack maps stories to matching immersive soundscape presets', () => {
  assert.equal(getRecommendedSceneForTrack('《深海两万里的秘密》'), 'deep-sea');
  assert.equal(getRecommendedSceneForTrack('《晚安，小月亮》'), 'starry-sky');
  assert.equal(getRecommendedSceneForTrack('《小小宇航员的星空日记》'), 'starry-sky');
  assert.equal(getRecommendedSceneForTrack('《小熊帕丁的晚安信箱》'), 'rain-fire');
  assert.equal(getRecommendedSceneForTrack('《森林里的小刺猬》'), 'forest-night');

  // Every recommended preset key must exist in MIXER_PRESETS
  const keys = ['deep-sea', 'starry-sky', 'rain-fire', 'forest-night', 'brook-meadow', 'sweet-lullaby'];
  for (const key of keys) {
    assert.ok(MIXER_PRESETS[key], `Missing preset ${key}`);
  }
});

test('STORY_FOLEY_EFFECTS defines 6 unique acoustic foley cues within safe frequency bounds', () => {
  assert.equal(STORY_FOLEY_EFFECTS.length, 6);
  const ids = new Set(STORY_FOLEY_EFFECTS.map((f) => f.id));
  assert.equal(ids.size, 6);
  for (const effect of STORY_FOLEY_EFFECTS) {
    assert.ok(effect.label.length > 0);
    assert.ok(effect.durationMs >= 200 && effect.durationMs <= 2000);
    assert.ok(effect.peakFreqHz >= 150 && effect.peakFreqHz <= 4000);
  }
});

test('buildSoundscapeStatusSummary reflects active track count and live playback status', () => {
  const paused = buildSoundscapeStatusSummary(INITIAL_MIXER_TRACKS, false);
  assert.equal(paused.activeCount, 2);
  assert.equal(paused.statusLabel, '已选 2 轨');
  assert.equal(paused.summaryText, '夏夜虫鸣 · 温暖壁炉');

  const playing = buildSoundscapeStatusSummary(INITIAL_MIXER_TRACKS, true);
  assert.equal(playing.statusLabel, '播放中');

  const allOn = INITIAL_MIXER_TRACKS.map((t) => ({ ...t, active: true }));
  const truncated = buildSoundscapeStatusSummary(allOn, true);
  assert.equal(truncated.activeCount, 8);
  assert.ok(truncated.summaryText.includes('等8轨'));
});
