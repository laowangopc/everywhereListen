import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style as StatusBarStyle } from '@capacitor/status-bar';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { sanitizeNativeFilename } from './nativeConfig';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): string {
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'heavy' | 'success'
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
      return;
    }
    const style =
      kind === 'heavy'
        ? ImpactStyle.Heavy
        : kind === 'medium'
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
    await Haptics.impact({ style });
  } catch {
    // Gracefully ignore if haptics hardware is unavailable
  }
}

export async function syncNativeStatusBar(
  darkMode: boolean,
  sleepDimmed = false
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const color = sleepDimmed ? '#03050a' : darkMode ? '#101816' : '#f4f8f6';
    const style =
      sleepDimmed || darkMode ? StatusBarStyle.Dark : StatusBarStyle.Light;
    await StatusBar.setBackgroundColor({ color });
    await StatusBar.setStyle({ style });
  } catch {
    // Ignore on unsupported devices
  }
}

export async function speakNativeChinese(
  text: string,
  rate = 0.92,
  pitch = 1.08
): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    await TextToSpeech.stop().catch(() => {});
    await TextToSpeech.speak({
      text,
      lang: 'zh-CN',
      rate,
      pitch,
      volume: 0.9,
      category: 'ambient',
    });
    return true;
  } catch {
    return false;
  }
}

export async function stopNativeSpeaking(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await TextToSpeech.stop();
  } catch {
    // Ignore
  }
}

function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

export async function saveReportImageNative(
  dataUrl: string,
  filename: string
): Promise<{ ok: boolean; path?: string }> {
  if (!isNativeApp()) return { ok: false };
  const safeName = sanitizeNativeFilename(filename);
  const base64Data = stripDataUrlPrefix(dataUrl);

  try {
    const result = await Filesystem.writeFile({
      path: `StoryWalkman/${safeName}`,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    return { ok: true, path: result.uri };
  } catch {
    // Fallback to app cache + share sheet if scoped storage blocks Documents
    try {
      const cached = await Filesystem.writeFile({
        path: safeName,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title: '保存月度宝宝睡眠成长报告',
        files: [cached.uri],
      });
      return { ok: true, path: cached.uri };
    } catch {
      return { ok: false };
    }
  }
}

export async function saveTextFileNative(
  content: string,
  filename: string
): Promise<{ ok: boolean; path?: string }> {
  if (!isNativeApp()) return { ok: false };
  const safeName = sanitizeNativeFilename(filename);

  try {
    const result = await Filesystem.writeFile({
      path: `StoryWalkman/${safeName}`,
      data: content,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { ok: true, path: result.uri };
  } catch {
    try {
      const cached = await Filesystem.writeFile({
        path: safeName,
        data: content,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({
        title: '导出故事随身听本地备份',
        files: [cached.uri],
      });
      return { ok: true, path: cached.uri };
    } catch {
      return { ok: false };
    }
  }
}

export async function shareReportNative(options: {
  dataUrl: string;
  filename: string;
  title: string;
  text: string;
}): Promise<boolean> {
  if (!isNativeApp()) return false;
  const safeName = sanitizeNativeFilename(options.filename);
  const base64Data = stripDataUrlPrefix(options.dataUrl);

  try {
    const cached = await Filesystem.writeFile({
      path: safeName,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: options.title,
      text: options.text,
      files: [cached.uri],
      dialogTitle: options.title,
    });
    return true;
  } catch {
    return false;
  }
}

export function registerAndroidBackButton(onBack: () => void): () => void {
  if (!isNativeApp()) return () => {};
  let removed = false;
  let removeHandle: (() => Promise<void>) | null = null;

  void CapApp.addListener('backButton', () => {
    onBack();
  }).then((listener) => {
    if (removed) {
      void listener.remove();
    } else {
      removeHandle = () => listener.remove();
    }
  });

  return () => {
    removed = true;
    if (removeHandle) {
      void removeHandle();
    }
  };
}

export async function minimizeNativeApp(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await CapApp.minimizeApp();
  } catch {
    // Ignore on platforms where minimizeApp is unavailable
  }
}
