import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBackupFilename,
  buildLocalBackupPayload,
  MAX_BACKUP_BYTES,
  parseAndValidateLocalBackup,
} from './localBackup';

test('buildBackupFilename formats YYYY-MM-DD filename cleanly', () => {
  const name = buildBackupFilename(new Date(2026, 11, 13));
  assert.equal(name, '故事随身听_本地备份_2026-12-13.json');
});

test('buildLocalBackupPayload and parseAndValidateLocalBackup round-trip valid state', () => {
  const payload = buildLocalBackupPayload(
    {
      familyName: '小糯米的晚安电台',
      todayMinutes: 28,
      dailyLimit: 40,
      sleepLockEnabled: true,
      darkMode: true,
      autoNightEnabled: true,
      nightScheduleIdx: 2,
      selectedVoice: '复古电台叔叔',
      aiStyle: 'explore',
      favoriteStoryIds: ['secret-radio', 'moon-boat'],
      cachedEpisodeKeys: ['secret-radio:0'],
      sleepDiaryEntries: {
        '2026-12-12': {
          dateKey: '2026-12-12',
          mood: 'sweet',
          bedtime: '21:15',
          storyTitle: '《森林里的小刺猬》',
          note: '听完两集就安稳睡着啦',
          flowerEarned: true,
        },
      },
      aiHistory: [{ time: '昨晚', q: '为什么云会飘？', style: '温柔哄睡' }],
    },
    '2026-12-13T08:00:00.000Z'
  );

  const parsed = parseAndValidateLocalBackup(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(parsed.data.familyName, '小糯米的晚安电台');
  assert.equal(parsed.data.dailyLimit, 40);
  assert.equal(parsed.data.selectedVoice, '复古电台叔叔');
  assert.equal(parsed.data.aiStyle, 'explore');
  assert.equal(parsed.summary.diaryCount, 1);
  assert.equal(parsed.summary.favoriteCount, 2);
  assert.equal(parsed.summary.historyCount, 1);
});

test('parseAndValidateLocalBackup rejects invalid apps, oversized payloads, and sanitizes malicious fields', () => {
  assert.equal(parseAndValidateLocalBackup('').ok, false);
  assert.equal(parseAndValidateLocalBackup('{not-json').ok, false);
  assert.equal(
    parseAndValidateLocalBackup(JSON.stringify({ app: 'other-app', data: {} }))
      .ok,
    false
  );
  assert.equal(
    parseAndValidateLocalBackup('x'.repeat(MAX_BACKUP_BYTES + 10)).ok,
    false
  );

  const tampered = parseAndValidateLocalBackup(
    JSON.stringify({
      app: 'story-walkman',
      version: 1,
      data: {
        familyName: '   ',
        todayMinutes: 9999,
        dailyLimit: 5,
        selectedVoice: '非法音色',
        nightScheduleIdx: 99,
        sleepDiaryEntries: {
          '../bad-key': { dateKey: '../bad-key', mood: 'sweet' },
          '2026-12-10': {
            dateKey: '2026-12-10',
            mood: 'calm',
            bedtime: '20:50',
            storyTitle: '晚安故事',
            note: '很棒',
            flowerEarned: true,
          },
        },
      },
    })
  );

  assert.equal(tampered.ok, true);
  if (!tampered.ok) return;
  assert.equal(tampered.data.familyName, '林小星的家庭电台');
  assert.equal(tampered.data.todayMinutes, 240);
  assert.equal(tampered.data.dailyLimit, 15);
  assert.equal(tampered.data.selectedVoice, '温柔妈妈音');
  assert.equal(tampered.data.nightScheduleIdx, 3);
  assert.equal(Object.keys(tampered.data.sleepDiaryEntries).length, 1);
  assert.equal(
    tampered.data.sleepDiaryEntries['2026-12-10']?.flowerEarned,
    true
  );
});
