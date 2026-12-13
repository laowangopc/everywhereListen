import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AiView } from './components/AiView';
import { AppModals } from './components/AppModals';
import { DetailView } from './components/DetailView';
import { MonthlyReportModal } from './components/MonthlyReportModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlayerView } from './components/PlayerView';
import { ProfileView } from './components/ProfileView';
import { ShelfView } from './components/ShelfView';
import { StarlightSleepOverlay } from './components/StarlightSleepOverlay';
import { TimerView } from './components/TimerView';
import {
  INITIAL_AI_HISTORY,
  INITIAL_MIXER_TRACKS,
  INITIAL_SHELF_STORIES,
  INITIAL_TRACKS,
  MIXER_PRESETS,
  NIGHT_SCHEDULES,
} from './data/stories';
import {
  AiHistoryRecord,
  AiStyle,
  AiVoiceOption,
  MixerTrack,
  ModalId,
  ShelfStory,
  StoryFoleyId,
  Track,
  ViewId,
} from './types';
import { ambientAudio } from './utils/audioEngine';
import { cassetteAudio } from './utils/cassetteAudio';
import { DECK_TIMING_MS, DeckPhase } from './utils/cassetteDeckLogic';
import {
  buildBackupFilename,
  buildLocalBackupPayload,
  parseAndValidateLocalBackup,
} from './utils/localBackup';
import {
  buildInitialSleepDiary,
  SleepDiaryEntry,
} from './utils/sleepDiaryLogic';
import { mergeStoredMixerTracks } from './utils/soundscapeLogic';
import {
  computeStarlightDimState,
  STARLIGHT_DIM_WINDOW_SEC,
} from './utils/starlightDimLogic';
import {
  isNativeApp,
  minimizeNativeApp,
  registerAndroidBackButton,
  saveTextFileNative,
  syncNativeStatusBar,
  triggerHaptic,
} from './utils/nativeBridge';
import { resolveBackButtonAction } from './utils/nativeConfig';
import { clampDailyLimit, isWithinNightSchedule } from './utils/storyLogic';

const MAIN_TABS: Array<{
  id: ViewId;
  icon: string;
  label: string;
}> = [
  { id: 'view-player', icon: 'radio', label: '随身听' },
  { id: 'view-ai', icon: 'graphic_eq', label: 'AI互动' },
  { id: 'view-shelf', icon: 'menu_book', label: '故事书架' },
  { id: 'view-profile', icon: 'person', label: '我的' },
];

const MAIN_TAB_IDS = new Set<ViewId>(MAIN_TABS.map((t) => t.id));

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function extractFavoriteIds(stories: ShelfStory[]): string[] {
  return stories.filter((s) => s.liked).map((s) => s.id);
}

function extractCachedEpisodeKeys(stories: ShelfStory[]): string[] {
  const keys: string[] = [];
  stories.forEach((story) => {
    story.episodes.forEach((ep, idx) => {
      if (ep.cached) {
        keys.push(`${story.id}:${idx}`);
      }
    });
  });
  return keys;
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewId>('view-player');
  const [previousView, setPreviousView] = useState<ViewId>('view-player');

  // Local Family Profile State (100% offline-friendly, no external account needed)
  const [familyName, setFamilyName] = useState<string>(() =>
    readStored('story_walkman_family_name_v1', '林小星的家庭电台')
  );
  const [todayMinutes, setTodayMinutes] = useState<number>(() =>
    readStored('story_walkman_today_mins', 35)
  );
  const [activeMixerPreset, setActiveMixerPreset] = useState('forest');

  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [deckPhase, setDeckPhase] = useState<DeckPhase>('loaded');
  const [deckSfxEnabled, setDeckSfxEnabled] = useState<boolean>(() =>
    readStored('story_walkman_deck_sfx', true)
  );

  const [shelfStories, setShelfStories] = useState<ShelfStory[]>(() => {
    const stored = readStored<ShelfStory[]>(
      'story_walkman_shelf_v2',
      INITIAL_SHELF_STORIES
    );
    const storedById = new Map(stored.map((item) => [item.id, item]));
    return INITIAL_SHELF_STORIES.map((def) => {
      const saved = storedById.get(def.id);
      if (!saved) return def;
      return {
        ...def,
        liked: saved.liked,
        episodes: def.episodes.map((ep, idx) => ({
          ...ep,
          cached: saved.episodes?.[idx]?.cached ?? ep.cached,
        })),
      };
    });
  });
  const [activeDetailId, setActiveDetailId] = useState<string>('secret-radio');

  const [aiStyle, setAiStyle] = useState<AiStyle>('gentle');
  const [aiHistory, setAiHistory] = useState<AiHistoryRecord[]>(() =>
    readStored('story_walkman_ai_history', INITIAL_AI_HISTORY)
  );
  const [sleepDiaryEntries, setSleepDiaryEntries] = useState<
    Record<string, SleepDiaryEntry>
  >(() => readStored('story_walkman_sleep_diary_v1', buildInitialSleepDiary()));

  const [timerSeconds, setTimerSeconds] = useState(30 * 60);
  const [timerMaxSeconds, setTimerMaxSeconds] = useState(30 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerHasStarted, setTimerHasStarted] = useState(false);
  const [fadeEnabled, setFadeEnabled] = useState(true);
  const [starlightDimEnabled, setStarlightDimEnabled] = useState<boolean>(() =>
    readStored('story_walkman_starlight_dim_v1', true)
  );
  const [sleepScreenOff, setSleepScreenOff] = useState(false);
  const [starlightDismissed, setStarlightDismissed] = useState(false);

  const [mixerTracks, setMixerTracks] = useState<MixerTrack[]>(() =>
    mergeStoredMixerTracks(
      readStored<unknown>('story_walkman_mixer_v2', INITIAL_MIXER_TRACKS),
      INITIAL_MIXER_TRACKS
    )
  );
  const [ambientEnabled, setAmbientEnabled] = useState(false);

  const [dailyLimit, setDailyLimit] = useState<number>(() =>
    readStored('story_walkman_limit', 45)
  );
  const [sleepLockEnabled, setSleepLockEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readStored('story_walkman_dark', false)
  );
  const [autoNightEnabled, setAutoNightEnabled] = useState(false);
  const [nightScheduleIdx, setNightScheduleIdx] = useState(0);
  const [selectedVoice, setSelectedVoice] = useState<AiVoiceOption>(() =>
    readStored('story_walkman_voice', '温柔妈妈音')
  );
  const [cachedCount, setCachedCount] = useState(12);
  const [cacheSizeMb, setCacheSizeMb] = useState(186);

  const [activeModal, setActiveModal] = useState<ModalId | null>(null);
  const [monthlyReportOpen, setMonthlyReportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const deckTimersRef = useRef<number[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const playSecondsAccumRef = useRef(0);

  const clearDeckTimers = useCallback(() => {
    deckTimersRef.current.forEach((id) => window.clearTimeout(id));
    deckTimersRef.current = [];
  }, []);

  useEffect(() => {
    cassetteAudio.setEnabled(deckSfxEnabled);
    try {
      window.localStorage.setItem(
        'story_walkman_deck_sfx',
        JSON.stringify(deckSfxEnabled)
      );
    } catch {}
  }, [deckSfxEnabled]);

  useEffect(() => clearDeckTimers, [clearDeckTimers]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 2200);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_family_name_v1',
        JSON.stringify(familyName)
      );
    } catch {}
  }, [familyName]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    void syncNativeStatusBar(darkMode, sleepScreenOff);
    try {
      window.localStorage.setItem('story_walkman_dark', JSON.stringify(darkMode));
    } catch {}
  }, [darkMode, sleepScreenOff]);

  useEffect(() => {
    return registerAndroidBackButton(() => {
      const action = resolveBackButtonAction({
        sleepScreenOff,
        monthlyReportOpen,
        activeModal,
        currentView,
      });
      if (action === 'wake-sleep-screen') {
        setSleepScreenOff(false);
        setStarlightDismissed(false);
        setTimerSeconds(30 * 60);
        setTimerMaxSeconds(30 * 60);
        ambientAudio.setFadeMultiplier(1);
        showToast('已唤醒故事随身听');
      } else if (action === 'close-monthly-report') {
        setMonthlyReportOpen(false);
      } else if (action === 'close-modal') {
        setActiveModal(null);
      } else if (action === 'go-back') {
        setCurrentView(previousView || 'view-player');
      } else if (action === 'go-player') {
        setPreviousView(currentView);
        setCurrentView('view-player');
      } else {
        void minimizeNativeApp();
      }
    });
  }, [
    sleepScreenOff,
    monthlyReportOpen,
    activeModal,
    currentView,
    previousView,
    showToast,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_shelf_v2',
        JSON.stringify(shelfStories)
      );
    } catch {}
  }, [shelfStories]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_ai_history',
        JSON.stringify(aiHistory)
      );
    } catch {}
  }, [aiHistory]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_sleep_diary_v1',
        JSON.stringify(sleepDiaryEntries)
      );
    } catch {}
  }, [sleepDiaryEntries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_today_mins',
        JSON.stringify(todayMinutes)
      );
    } catch {}
  }, [todayMinutes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_mixer_v2',
        JSON.stringify(mixerTracks)
      );
    } catch {}
    if (ambientEnabled) {
      ambientAudio.syncIfActive(mixerTracks);
    }
  }, [mixerTracks, ambientEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_limit',
        JSON.stringify(dailyLimit)
      );
    } catch {}
  }, [dailyLimit]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_voice',
        JSON.stringify(selectedVoice)
      );
    } catch {}
  }, [selectedVoice]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'story_walkman_starlight_dim_v1',
        JSON.stringify(starlightDimEnabled)
      );
    } catch {}
  }, [starlightDimEnabled]);

  useEffect(() => {
    if (!autoNightEnabled) return;
    const check = () => {
      const shouldBeDark = isWithinNightSchedule(
        NIGHT_SCHEDULES[nightScheduleIdx]
      );
      setDarkMode(shouldBeDark);
    };
    const id = window.setInterval(check, 60000);
    return () => window.clearInterval(id);
  }, [autoNightEnabled, nightScheduleIdx]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setTracks((prev) => {
        const next = [...prev];
        const cur = next[currentTrackIdx];
        if (!cur) return prev;
        if (cur.current < cur.duration) {
          next[currentTrackIdx] = { ...cur, current: cur.current + 1 };
          return next;
        }
        setCurrentTrackIdx((idx) => (idx + 1) % prev.length);
        return prev;
      });

      // Accumulate real playback minutes locally once per 60s
      playSecondsAccumRef.current += 1;
      if (playSecondsAccumRef.current >= 60) {
        playSecondsAccumRef.current = 0;
        setTodayMinutes((m) => Math.min(240, m + 1));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrackIdx]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev > 1) {
          const next = prev - 1;
          if (prev > STARLIGHT_DIM_WINDOW_SEC && next <= STARLIGHT_DIM_WINDOW_SEC) {
            setStarlightDismissed(false);
          }
          if (fadeEnabled && next <= 60 && ambientEnabled) {
            ambientAudio.setFadeMultiplier(next / 60);
          }
          return next;
        }
        setTimerRunning(false);
        setTimerHasStarted(false);
        setIsPlaying(false);
        if (ambientEnabled) {
          ambientAudio.stopAll();
          setAmbientEnabled(false);
        }
        if (starlightDimEnabled) {
          setSleepScreenOff(true);
          setStarlightDismissed(false);
        } else {
          showToast('定时结束，已温柔暂停播放');
        }
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, fadeEnabled, ambientEnabled, starlightDimEnabled, showToast]);

  const handleUpdateFamilyName = (nextName: string) => {
    setFamilyName(nextName);
    showToast(`家庭电台已更名为「${nextName}」`);
  };

  const handleExportLocalBackup = async () => {
    const payload = buildLocalBackupPayload({
      familyName,
      todayMinutes,
      dailyLimit,
      sleepLockEnabled,
      darkMode,
      autoNightEnabled,
      nightScheduleIdx,
      selectedVoice,
      aiStyle,
      favoriteStoryIds: extractFavoriteIds(shelfStories),
      cachedEpisodeKeys: extractCachedEpisodeKeys(shelfStories),
      sleepDiaryEntries,
      aiHistory,
    });
    const json = JSON.stringify(payload, null, 2);
    const filename = buildBackupFilename();

    if (isNativeApp()) {
      const saved = await saveTextFileNative(json, filename);
      if (saved.ok) {
        void triggerHaptic('success');
        showToast('已导出本地备份至手机文档目录（StoryWalkman）');
      } else {
        showToast('导出备份未完成，请检查存储权限后重试');
      }
      return;
    }

    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('已导出本地备份文件，换手机时可随时导入恢复');
    } catch {
      showToast('导出备份失败，请稍后重试');
    }
  };

  const handleImportLocalBackup = (rawJson: string) => {
    const result = parseAndValidateLocalBackup(rawJson);
    if (!result.ok) {
      showToast(result.error);
      return;
    }

    const restored = result.data;
    setFamilyName(restored.familyName);
    setTodayMinutes(restored.todayMinutes);
    setDailyLimit(restored.dailyLimit);
    setSleepLockEnabled(restored.sleepLockEnabled);
    setDarkMode(restored.darkMode);
    setAutoNightEnabled(restored.autoNightEnabled);
    setNightScheduleIdx(restored.nightScheduleIdx);
    setSelectedVoice(restored.selectedVoice);
    setAiStyle(restored.aiStyle);

    const favSet = new Set(restored.favoriteStoryIds);
    const cacheSet = new Set(restored.cachedEpisodeKeys);
    setShelfStories((prev) =>
      prev.map((story) => ({
        ...story,
        liked: favSet.has(story.id),
        episodes: story.episodes.map((ep, idx) => ({
          ...ep,
          cached: cacheSet.has(`${story.id}:${idx}`),
        })),
      }))
    );

    if (Object.keys(restored.sleepDiaryEntries).length > 0) {
      setSleepDiaryEntries(restored.sleepDiaryEntries);
    }
    if (restored.aiHistory.length > 0) {
      setAiHistory(restored.aiHistory);
    }

    void triggerHaptic('success');
    showToast(
      `已恢复备份：${result.summary.diaryCount} 天睡眠日记、${result.summary.favoriteCount} 个收藏故事`
    );
  };

  const navigateTo = (viewId: ViewId) => {
    if (viewId === currentView) return;
    setPreviousView(currentView);
    setCurrentView(viewId);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    navigateTo(previousView || 'view-player');
  };

  const scheduleDeckTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    deckTimersRef.current.push(id);
  };

  const handleEjectTape = () => {
    if (deckPhase === 'ejecting' || deckPhase === 'ejected') return;
    clearDeckTimers();
    setIsPlaying(false);
    cassetteAudio.playEject();
    void triggerHaptic('medium');
    setDeckPhase('ejecting');
    scheduleDeckTimer(() => {
      setDeckPhase('ejected');
      showToast('已弹出磁带，可换下一盘或轻点放回');
    }, DECK_TIMING_MS.ejectMs);
  };

  const handleInsertTape = () => {
    if (deckPhase === 'inserting' || deckPhase === 'loaded') return;
    clearDeckTimers();
    cassetteAudio.playInsert();
    void triggerHaptic('heavy');
    setDeckPhase('inserting');
    scheduleDeckTimer(() => {
      setDeckPhase('loaded');
      setIsPlaying(true);
    }, DECK_TIMING_MS.insertMs);
  };

  const handleTogglePlay = () => {
    if (deckPhase === 'ejecting' || deckPhase === 'inserting') return;
    if (deckPhase === 'ejected') {
      handleInsertTape();
      return;
    }
    cassetteAudio.playButtonClick();
    setIsPlaying((p) => !p);
  };

  const swapTrackMechanically = (nextIdx: number, toastPrefix = '已换入：') => {
    clearDeckTimers();
    const targetTrack = tracks[nextIdx];
    if (deckPhase === 'ejected') {
      setCurrentTrackIdx(nextIdx);
      cassetteAudio.playInsert();
      setDeckPhase('inserting');
      scheduleDeckTimer(() => {
        setDeckPhase('loaded');
        setIsPlaying(true);
        if (targetTrack) showToast(`${toastPrefix}${targetTrack.title}`);
      }, DECK_TIMING_MS.insertMs);
      return;
    }

    setIsPlaying(false);
    cassetteAudio.playEject();
    setDeckPhase('ejecting');
    scheduleDeckTimer(() => {
      setCurrentTrackIdx(nextIdx);
      setDeckPhase('ejected');
      scheduleDeckTimer(() => {
        cassetteAudio.playInsert();
        setDeckPhase('inserting');
        scheduleDeckTimer(() => {
          setDeckPhase('loaded');
          setIsPlaying(true);
          if (targetTrack) showToast(`${toastPrefix}${targetTrack.title}`);
        }, DECK_TIMING_MS.insertMs);
      }, DECK_TIMING_MS.swapPauseMs);
    }, DECK_TIMING_MS.ejectMs);
  };

  const loadTrack = (idx: number) => {
    const normalized = (idx + tracks.length) % tracks.length;
    clearDeckTimers();
    setCurrentTrackIdx(normalized);
    cassetteAudio.playInsert();
    setDeckPhase('inserting');
    scheduleDeckTimer(() => {
      setDeckPhase('loaded');
      setIsPlaying(true);
    }, DECK_TIMING_MS.insertMs);
  };

  const handlePrevTrack = () => {
    const nextIdx = (currentTrackIdx - 1 + tracks.length) % tracks.length;
    swapTrackMechanically(nextIdx, '已换入：');
  };

  const handleNextTrack = () => {
    const nextIdx = (currentTrackIdx + 1) % tracks.length;
    swapTrackMechanically(nextIdx, '已换入：');
  };

  const handleSeek = (newTime: number) => {
    setTracks((prev) => {
      const next = [...prev];
      next[currentTrackIdx] = { ...next[currentTrackIdx], current: newTime };
      return next;
    });
  };

  const handleOpenDetail = (storyId: string) => {
    setActiveDetailId(storyId);
    navigateTo('view-detail');
  };

  const handleToggleLike = (storyId: string) => {
    setShelfStories((prev) =>
      prev.map((s) => {
        if (s.id !== storyId) return s;
        const nextLiked = !s.liked;
        showToast(nextLiked ? `已收藏《${s.title}》` : '已取消收藏');
        return { ...s, liked: nextLiked };
      })
    );
  };

  const handleToggleEpCache = (storyId: string, epIdx: number) => {
    setShelfStories((prev) =>
      prev.map((s) => {
        if (s.id !== storyId) return s;
        const nextEps = s.episodes.map((ep, i) => {
          if (i !== epIdx) return ep;
          const nextCached = !ep.cached;
          showToast(
            nextCached ? `已离线缓存：${ep.name}` : `已取消缓存：${ep.name}`
          );
          return { ...ep, cached: nextCached };
        });
        return { ...s, episodes: nextEps };
      })
    );
  };

  const handlePlayEpisode = (story: ShelfStory, epIdx: number) => {
    const ep = story.episodes[epIdx] || story.episodes[0];
    setTracks((prev) => {
      const next = [...prev];
      next[currentTrackIdx] = {
        ...next[currentTrackIdx],
        title: `《${story.title}》`,
        sub: ep.name,
        ep: `第 ${epIdx + 1} 集`,
        emoji: story.emoji,
        cover: story.cover,
        current: 0,
      };
      return next;
    });
    clearDeckTimers();
    setIsPlaying(false);
    navigateTo('view-player');
    cassetteAudio.playInsert();
    setDeckPhase('inserting');
    scheduleDeckTimer(() => {
      setDeckPhase('loaded');
      setIsPlaying(true);
    }, DECK_TIMING_MS.insertMs);
    showToast(`正在装入并播放《${story.title}》`);
  };

  const handleAddHistory = (record: AiHistoryRecord, _answerText: string) => {
    setAiHistory((prev) => [record, ...prev].slice(0, 10));
  };

  const handleSaveSleepDiary = (entry: SleepDiaryEntry) => {
    const isNew = !sleepDiaryEntries[entry.dateKey];
    setSleepDiaryEntries((prev) => ({
      ...prev,
      [entry.dateKey]: entry,
    }));
    void triggerHaptic(isNew ? 'success' : 'light');
    showToast(
      isNew ? '🌸 打卡成功！恭喜宝贝获得一朵小红花' : '已更新宝宝睡眠日记'
    );
  };

  const handleToggleTimerRunning = () => {
    if (timerRunning) {
      setTimerRunning(false);
    } else {
      setSleepScreenOff(false);
      setStarlightDismissed(false);
      if (timerSeconds === 0) {
        setTimerSeconds(30 * 60);
        setTimerMaxSeconds(30 * 60);
      }
      setTimerRunning(true);
      setTimerHasStarted(true);
      showToast('睡前倒计时已开始');
    }
  };

  const handleSelectPresetMinutes = (mins: number, customLabel?: string) => {
    const secs = mins * 60;
    setSleepScreenOff(false);
    setStarlightDismissed(false);
    setTimerSeconds(secs);
    setTimerMaxSeconds(secs);
    showToast(customLabel ? `已设为：${customLabel}` : `定时已设为 ${mins} 分钟`);
  };

  const handleStartLastMinuteStarlight = () => {
    setStarlightDimEnabled(true);
    setSleepScreenOff(false);
    setStarlightDismissed(false);
    setTimerSeconds(STARLIGHT_DIM_WINDOW_SEC);
    setTimerMaxSeconds(STARLIGHT_DIM_WINDOW_SEC);
    setTimerRunning(true);
    setTimerHasStarted(true);
    if (deckPhase === 'loaded' && !isPlaying) {
      setIsPlaying(true);
    }
    if (currentView !== 'view-player') {
      navigateTo('view-player');
    }
    showToast('✨ 已进入最后 1 分钟星空渐暗伴睡');
  };

  const handleExtendStarlightTimer = () => {
    const extra = 5 * 60;
    setSleepScreenOff(false);
    setStarlightDismissed(false);
    setTimerSeconds((prev) => {
      const next = prev + extra;
      setTimerMaxSeconds((max) => Math.max(max, next));
      return next;
    });
    if (ambientEnabled) {
      ambientAudio.setFadeMultiplier(1);
    }
    showToast('已延长伴睡倒计时 5 分钟');
  };

  const handleWakeSleepScreen = () => {
    setSleepScreenOff(false);
    setStarlightDismissed(false);
    setTimerSeconds(30 * 60);
    setTimerMaxSeconds(30 * 60);
    ambientAudio.setFadeMultiplier(1);
    showToast('已唤醒故事随身听');
  };

  const handleApplyMixerPreset = (presetKey: string) => {
    const preset = MIXER_PRESETS[presetKey];
    if (!preset) return;
    setActiveMixerPreset(presetKey);
    const nextTracks = mixerTracks.map((t) => {
      const cfg = preset.tracks[t.id];
      return cfg ? { ...t, active: cfg.active, vol: cfg.vol } : t;
    });
    setMixerTracks(nextTracks);
    setAmbientEnabled(true);
    ambientAudio.startAndSync(nextTracks, true);
    showToast(`${preset.emoji} 已切换沉浸场景：${preset.label}`);
  };

  const handleToggleMixerTrack = (id: MixerTrack['id'], checked: boolean) => {
    setActiveMixerPreset('');
    const nextTracks = mixerTracks.map((t) => {
      if (t.id !== id) return t;
      showToast(`${checked ? '已开启' : '已关闭'} ${t.name}`);
      return { ...t, active: checked };
    });
    setMixerTracks(nextTracks);
    if (checked && !ambientEnabled) {
      setAmbientEnabled(true);
      ambientAudio.startAndSync(nextTracks, true);
    }
  };

  const handleUpdateMixerVol = (id: MixerTrack['id'], vol: number) => {
    setActiveMixerPreset('');
    setMixerTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, vol } : t))
    );
  };

  const handleToggleAmbientAudio = () => {
    const next = !ambientEnabled;
    if (next && mixerTracks.every((t) => !t.active)) {
      const fallbackTracks = mixerTracks.map((t) =>
        t.id === 'wind' || t.id === 'cricket' ? { ...t, active: true } : t
      );
      setMixerTracks(fallbackTracks);
      setAmbientEnabled(true);
      ambientAudio.startAndSync(fallbackTracks, true);
      showToast('已开启拟真背景环境音');
      return;
    }
    setAmbientEnabled(next);
    ambientAudio.startAndSync(mixerTracks, next);
    showToast(next ? '已开启拟真背景环境音' : '已静音背景环境音');
  };

  const handlePlayStoryFoley = (sfxId: StoryFoleyId, label: string) => {
    ambientAudio.playStoryFoley(sfxId);
    showToast(`✨ 已触发故事音效：${label}`);
  };

  const handleStartSleepMode = () => {
    setAmbientEnabled(true);
    ambientAudio.startAndSync(mixerTracks, true);
    if (!timerRunning) {
      setTimerRunning(true);
      setTimerHasStarted(true);
    }
    setActiveModal('modal-sleep-tip');
  };

  const handleToggleDarkMode = (checked: boolean) => {
    setDarkMode(checked);
    showToast(checked ? '已开启夜间深色护眼模式' : '已切换为日间清新模式');
  };

  const handleToggleAutoNight = (checked: boolean) => {
    setAutoNightEnabled(checked);
    const s = NIGHT_SCHEDULES[nightScheduleIdx];
    if (checked) {
      if (isWithinNightSchedule(s)) {
        setDarkMode(true);
        showToast(`已开启定时夜间模式（${s.label}），当前已生效`);
      } else {
        showToast(`已开启定时夜间模式（${s.label}）`);
      }
    } else {
      showToast('已关闭定时自动夜间模式');
    }
  };

  const handleCycleNightSchedule = () => {
    const nextIdx = (nightScheduleIdx + 1) % NIGHT_SCHEDULES.length;
    setNightScheduleIdx(nextIdx);
    const s = NIGHT_SCHEDULES[nextIdx];
    if (autoNightEnabled) {
      setDarkMode(isWithinNightSchedule(s));
    }
    showToast(`夜间生效时段已切换为：${s.label}`);
  };

  const handleSimulateAutoNightTrigger = () => {
    setAutoNightEnabled(true);
    setDarkMode(true);
    const s = NIGHT_SCHEDULES[nightScheduleIdx];
    showToast(
      `🌙 已到达 ${s.label.split(' - ')[0]}，自动开启夜间护眼模式`
    );
  };

  const activeTrack = tracks[currentTrackIdx] || tracks[0];
  const activeDetailStory =
    shelfStories.find((s) => s.id === activeDetailId) || shelfStories[0];
  const favoriteStories = shelfStories.filter((s) => s.liked);
  const starlightDimState = computeStarlightDimState({
    timerRunning,
    timerSeconds,
    sleepScreenOff,
    enabled: starlightDimEnabled,
    dismissed: starlightDismissed,
  });

  return (
    <div className="min-h-screen flex items-center justify-center sm:py-6 studio-backdrop transition-colors duration-300">
      {/* Sculpted Ceramic-Titanium Mobile Chassis (Full-Bleed Native on Android Mobile) */}
      <div className="phone-chassis w-full sm:w-[412px] h-[100dvh] sm:h-[852px] bg-surface relative sm:rounded-[44px] sm:border-[7px] sm:border-[#dfe8e3] dark:sm:border-[#24302c] flex flex-col overflow-hidden transition-colors duration-300">
        {/* Desktop-only simulated bezel status bar (hidden on real Android mobile screens) */}
        <div className="hidden sm:flex bg-surface/90 px-6 pt-2.5 pb-1.5 items-center justify-between text-[11px] font-bold text-on-surface shrink-0 select-none z-30 transition-colors duration-300">
          <span className="tabular-nums">20:30</span>
          <div className="w-24 h-[18px] bg-[#17211e] dark:bg-black rounded-full shadow-inner" />
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
              signal_cellular_alt
            </span>
            <span aria-hidden="true" className="material-symbols-outlined text-[14px]">
              wifi
            </span>
            <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
              battery_full
            </span>
          </div>
        </div>

        {/* Network Offline Status Banner */}
        <OfflineIndicator />

        {/* Scrollable App Content Area */}
        <main
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto no-scrollbar relative"
        >
          {currentView === 'view-player' && (
            <PlayerView
              track={activeTrack}
              isPlaying={isPlaying}
              deckPhase={deckPhase}
              deckSfxEnabled={deckSfxEnabled}
              timerSeconds={timerSeconds}
              timerRunning={timerRunning}
              starlightDimEnabled={starlightDimEnabled}
              mixerTracks={mixerTracks}
              ambientEnabled={ambientEnabled}
              activeMixerPreset={activeMixerPreset || null}
              onTogglePlay={handleTogglePlay}
              onPrevTrack={handlePrevTrack}
              onNextTrack={handleNextTrack}
              onEjectTape={handleEjectTape}
              onInsertTape={handleInsertTape}
              onToggleDeckSfx={() => {
                setDeckSfxEnabled((prev) => {
                  const next = !prev;
                  showToast(next ? '已开启磁带机械音效' : '已静音磁带机械音效');
                  return next;
                });
              }}
              onToggleAmbientAudio={handleToggleAmbientAudio}
              onApplyMixerPreset={handleApplyMixerPreset}
              onToggleMixerTrack={handleToggleMixerTrack}
              onUpdateMixerVol={handleUpdateMixerVol}
              onPlayStoryFoley={handlePlayStoryFoley}
              onStartLastMinuteStarlight={handleStartLastMinuteStarlight}
              onSeek={handleSeek}
              onNavigate={navigateTo}
              onOpenModal={setActiveModal}
            />
          )}

          {currentView === 'view-ai' && (
            <AiView
              aiStyle={aiStyle}
              selectedVoice={selectedVoice}
              currentStoryTitle={activeTrack.title}
              history={aiHistory}
              onChangeStyle={setAiStyle}
              onAddHistory={handleAddHistory}
              onNavigate={navigateTo}
              onShowToast={showToast}
            />
          )}

          {currentView === 'view-shelf' && (
            <ShelfView
              currentTrack={activeTrack}
              isPlaying={isPlaying}
              stories={shelfStories}
              onContinueListening={() => {
                if (!isPlaying) setIsPlaying(true);
                navigateTo('view-player');
                showToast(`继续播放：${activeTrack.title}`);
              }}
              onOpenDetail={handleOpenDetail}
              onToggleLike={handleToggleLike}
              onAddToQueue={(story) =>
                showToast(`《${story.title}》已加入播放队列`)
              }
              onNavigate={navigateTo}
            />
          )}

          {currentView === 'view-profile' && (
            <ProfileView
              familyName={familyName}
              todayMinutes={todayMinutes}
              dailyLimit={dailyLimit}
              sleepLockEnabled={sleepLockEnabled}
              darkMode={darkMode}
              autoNightEnabled={autoNightEnabled}
              nightScheduleIdx={nightScheduleIdx}
              selectedVoice={selectedVoice}
              cachedCount={cachedCount}
              cacheSizeMb={cacheSizeMb}
              sleepDiaryEntries={sleepDiaryEntries}
              currentStoryTitle={activeTrack.title}
              onUpdateFamilyName={handleUpdateFamilyName}
              onExportLocalBackup={() => void handleExportLocalBackup()}
              onImportLocalBackup={handleImportLocalBackup}
              onSaveSleepDiary={handleSaveSleepDiary}
              onAdjustLimit={(delta) =>
                setDailyLimit((d) => clampDailyLimit(d, delta))
              }
              onToggleSleepLock={(checked) => {
                setSleepLockEnabled(checked);
                showToast(
                  checked ? '已开启睡前自动锁屏' : '已关闭睡前自动锁屏'
                );
              }}
              onToggleDarkMode={handleToggleDarkMode}
              onToggleAutoNight={handleToggleAutoNight}
              onCycleNightSchedule={handleCycleNightSchedule}
              onSimulateAutoNightTrigger={handleSimulateAutoNightTrigger}
              onSelectVoice={(voice) => {
                setSelectedVoice(voice);
                showToast(`正在试听并切换：${voice}`);
              }}
              onOpenModal={setActiveModal}
              onOpenMonthlyReport={() => setMonthlyReportOpen(true)}
              onNavigate={navigateTo}
              onShowToast={showToast}
            />
          )}

          {currentView === 'view-detail' && (
            <DetailView
              story={activeDetailStory}
              onPlayEpisode={handlePlayEpisode}
              onToggleEpCache={handleToggleEpCache}
              onOpenShare={() => setActiveModal('modal-share')}
              onOpenModal={setActiveModal}
              onNavigate={navigateTo}
            />
          )}

          {currentView === 'view-timer' && (
            <TimerView
              timerSeconds={timerSeconds}
              timerMaxSeconds={timerMaxSeconds}
              timerRunning={timerRunning}
              timerHasStarted={timerHasStarted}
              fadeEnabled={fadeEnabled}
              starlightDimEnabled={starlightDimEnabled}
              mixerTracks={mixerTracks}
              ambientEnabled={ambientEnabled}
              onGoBack={goBack}
              onToggleTimerRunning={handleToggleTimerRunning}
              onSelectPresetMinutes={handleSelectPresetMinutes}
              onToggleFade={(checked) => {
                setFadeEnabled(checked);
                showToast(
                  checked ? '已开启倒计时音量渐弱' : '已关闭音量渐弱'
                );
              }}
              onToggleStarlightDim={(checked) => {
                setStarlightDimEnabled(checked);
                if (!checked) {
                  setSleepScreenOff(false);
                }
                showToast(
                  checked
                    ? '已开启最后 1 分钟星空渐暗熄屏'
                    : '已关闭星空渐暗伴睡过渡'
                );
              }}
              onPreviewLastMinuteStarlight={handleStartLastMinuteStarlight}
              onApplyMixerPreset={handleApplyMixerPreset}
              onToggleMixerTrack={handleToggleMixerTrack}
              onUpdateMixerVol={handleUpdateMixerVol}
              onStartSleepMode={handleStartSleepMode}
              onToggleAmbientAudio={handleToggleAmbientAudio}
              onOpenModal={setActiveModal}
            />
          )}
        </main>

        {/* Floating Frosted Glass Bottom Dock with Soft Bottom Fade Scrim */}
        {MAIN_TAB_IDS.has(currentView) && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-6 pb-3 px-4 bg-gradient-to-t from-surface via-surface/85 to-transparent z-30">
            <nav
              aria-label="主导航"
              className="pointer-events-auto glass-float rounded-[26px] p-1.5 flex justify-between items-center transition-colors duration-300"
            >
              {MAIN_TABS.map((tab) => {
                const active = currentView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    className={`flex-1 flex flex-col items-center justify-center py-2 px-2 rounded-[20px] transition whitespace-nowrap ${
                      active
                        ? 'btn-3d-primary'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                    onClick={() => navigateTo(tab.id)}
                  >
                    <span
                      aria-hidden="true"
                      className={`material-symbols-outlined text-[20px] ${
                        active ? 'icon-filled' : ''
                      }`}
                    >
                      {tab.icon}
                    </span>
                    <span className="text-[10px] font-bold mt-0.5 leading-none">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Modals */}
        <AppModals
          activeModal={activeModal}
          darkMode={darkMode}
          cacheSizeMb={cacheSizeMb}
          activeStory={activeDetailStory}
          favoriteStories={favoriteStories}
          onClose={() => setActiveModal(null)}
          onToggleDarkMode={handleToggleDarkMode}
          onConfirmClearCache={() => {
            const freed = cacheSizeMb;
            setActiveModal(null);
            setCachedCount(0);
            setCacheSizeMb(0);
            showToast(`已清理 ${freed} MB 缓存`);
          }}
          onConfirmCacheStory={() => {
            setActiveModal(null);
            setCachedCount((c) => c + 1);
            setCacheSizeMb((m) => m + 24);
            showToast('已加入离线缓存队列');
          }}
          onCopyShareCode={(code) => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(code).catch(() => {});
            }
            setActiveModal(null);
            showToast('已复制分享口令，快去分享吧');
          }}
          onShowToast={showToast}
          onOpenStoryDetail={handleOpenDetail}
          onPlayTrackIndex={(idx) => {
            loadTrack(idx);
            navigateTo('view-player');
          }}
        />

        <MonthlyReportModal
          open={monthlyReportOpen}
          entries={sleepDiaryEntries}
          familyName={familyName}
          dailyLimit={dailyLimit}
          todayMinutes={todayMinutes}
          currentStoryTitle={activeTrack.title}
          onClose={() => setMonthlyReportOpen(false)}
          onShowToast={showToast}
        />

        {/* Last-Minute Starry-Sky Progressive Dimming & Bedtime Screen-Off Overlay */}
        <StarlightSleepOverlay
          dimState={starlightDimState}
          timerSeconds={timerSeconds}
          storyTitle={activeTrack.title}
          onExtendTimer={handleExtendStarlightTimer}
          onMinimize={() => {
            setStarlightDismissed(true);
            showToast('已暂时收起星空界面，倒计时仍在进行');
          }}
          onRestore={() => setStarlightDismissed(false)}
          onWake={handleWakeSleepScreen}
        />

        {/* Floating Frosted Toast below header */}
        <div
          role="status"
          aria-live="polite"
          className={`absolute top-[92px] left-1/2 -translate-x-1/2 bg-on-surface/92 text-surface text-xs font-bold px-4 py-2 rounded-full shadow-lg pointer-events-none transition-opacity z-50 whitespace-nowrap max-w-[90%] truncate ${
            toastVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {toastMsg}
        </div>
      </div>
    </div>
  );
}
