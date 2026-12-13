import React, { useEffect, useRef, useState } from 'react';
import { AI_QA_BANK } from '../data/stories';
import { AiHistoryRecord, AiStyle, AiVoiceOption, ViewId } from '../types';
import { speakChinese, stopSpeaking } from '../utils/audioEngine';
import { isNativeApp } from '../utils/nativeBridge';
import { resolveApiUrl } from '../utils/nativeConfig';

interface AiViewProps {
  aiStyle: AiStyle;
  selectedVoice: AiVoiceOption;
  currentStoryTitle: string;
  history: AiHistoryRecord[];
  onChangeStyle: (style: AiStyle) => void;
  onAddHistory: (record: AiHistoryRecord, answerText: string) => void;
  onNavigate: (view: ViewId) => void;
  onShowToast: (msg: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export const AiView: React.FC<AiViewProps> = ({
  aiStyle,
  selectedVoice,
  currentStoryTitle,
  history,
  onChangeStyle,
  onAddHistory,
  onNavigate,
  onShowToast,
}) => {
  const [isDeerSpeaking, setIsDeerSpeaking] = useState(true);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hasChat, setHasChat] = useState(true);
  const [question, setQuestion] = useState('“为什么恐龙会灭绝呀？”');
  const [answer, setAnswer] = useState<string>(AI_QA_BANK.dinosaur.gentle);
  const [customInput, setCustomInput] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const typewriterRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      if (typewriterRef.current) {
        window.clearInterval(typewriterRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      stopSpeaking();
    };
  }, []);

  const playAnswerWithTypewriter = (fullAnswer: string) => {
    if (typewriterRef.current) {
      window.clearInterval(typewriterRef.current);
    }
    setAnswer('');
    setIsDeerSpeaking(true);
    let idx = 0;
    typewriterRef.current = window.setInterval(() => {
      idx += 2;
      setAnswer(fullAnswer.slice(0, idx));
      if (idx >= fullAnswer.length && typewriterRef.current) {
        setAnswer(fullAnswer);
        window.clearInterval(typewriterRef.current);
        typewriterRef.current = null;
      }
    }, 28);

    speakChinese(fullAnswer, aiStyle === 'gentle' ? 0.88 : 1.0, 1.1);
  };

  const askServerAi = async (
    rawQuestion: string,
    offlineFallback?: string
  ) => {
    const cleaned = rawQuestion.trim();
    if (!cleaned || isLoadingAi) return;

    stopSpeaking();
    if (typewriterRef.current) {
      window.clearInterval(typewriterRef.current);
      typewriterRef.current = null;
    }

    setHasChat(true);
    setQuestion(`“${cleaned}”`);
    setAiError(null);
    setCustomInput('');

    // Offline fallback only when browser genuinely has no internet & preset exists
    if (!navigator.onLine && offlineFallback) {
      onAddHistory(
        {
          time: '刚刚',
          q: cleaned,
          style: aiStyle === 'gentle' ? '温柔哄睡' : '活泼探索',
        },
        offlineFallback
      );
      playAnswerWithTypewriter(offlineFallback);
      onShowToast('离线模式：已使用本地故事库回复');
      return;
    }

    const endpoint = resolveApiUrl(
      '/api/ai/ask',
      import.meta.env.VITE_API_BASE_URL,
      isNativeApp()
    );

    if (endpoint.missingNativeBaseUrl) {
      if (offlineFallback) {
        onAddHistory(
          {
            time: '刚刚',
            q: cleaned,
            style: aiStyle === 'gentle' ? '温柔哄睡' : '活泼探索',
          },
          offlineFallback
        );
        playAnswerWithTypewriter(offlineFallback);
        onShowToast('未配置线上 AI 服务端地址，已使用内置故事库回复');
        return;
      }
      const errMsg =
        '当前安装包尚未配置线上 AI 服务地址（VITE_API_BASE_URL），请先体验下方趣味问答或重新打包配置。';
      setAiError(errMsg);
      onShowToast(errMsg);
      return;
    }

    setIsLoadingAi(true);
    setIsDeerSpeaking(false);
    setAnswer('');

    try {
      const res = await fetch(endpoint.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleaned,
          style: aiStyle,
          voice: selectedVoice,
          currentStory: currentStoryTitle,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
      };

      if (!res.ok || !data.answer) {
        const errMsg =
          data.error || '小鹿电台信号暂时有点弱，请稍后再试一次。';
        setAiError(errMsg);
        onShowToast(errMsg);
        return;
      }

      onAddHistory(
        {
          time: '刚刚',
          q: cleaned,
          style: aiStyle === 'gentle' ? '温柔哄睡' : '活泼探索',
        },
        data.answer
      );
      playAnswerWithTypewriter(data.answer);
    } catch {
      const errMsg = '网络好像断开啦，连接网络后就能向小鹿姐姐自由提问哦。';
      setAiError(errMsg);
      onShowToast(errMsg);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const toggleDeerState = () => {
    setIsDeerSpeaking((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
      }
      return next;
    });
  };

  const handleVoiceInput = () => {
    if (isListeningMic && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListeningMic(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Recognition) {
      toggleDeerState();
      onShowToast('当前浏览器不支持语音识别，可直接在输入框打字提问');
      return;
    }

    stopSpeaking();
    setIsDeerSpeaking(false);

    const rec = new Recognition();
    rec.lang = 'zh-CN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      setIsListeningMic(false);
      if (transcript) {
        void askServerAi(transcript);
      }
    };

    rec.onerror = () => {
      setIsListeningMic(false);
      onShowToast('没有听清声音，可以再点一次或在下方输入问题哦');
    };

    rec.onend = () => {
      setIsListeningMic(false);
    };

    recognitionRef.current = rec;
    setIsListeningMic(true);
    try {
      rec.start();
      onShowToast('小鹿正在聆听，请说出你的问题...');
    } catch {
      setIsListeningMic(false);
      onShowToast('麦克风启动失败，请检查权限或使用文字提问');
    }
  };

  const askQuickQuestion = (key: keyof typeof AI_QA_BANK) => {
    const qa = AI_QA_BANK[key];
    const fallback = aiStyle === 'gentle' ? qa.gentle : qa.explore;
    void askServerAi(qa.q, fallback);
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    void askServerAi(customInput);
  };

  const clearAiChat = () => {
    if (typewriterRef.current) {
      window.clearInterval(typewriterRef.current);
      typewriterRef.current = null;
    }
    stopSpeaking();
    setHasChat(false);
    setAiError(null);
    onShowToast('已清空当前对话');
  };

  const statusMessage = isListeningMic
    ? '正在用耳朵仔细听你说话...'
    : isLoadingAi
    ? '小鹿姐姐正在翻阅星空百科...'
    : isDeerSpeaking
    ? aiStyle === 'gentle'
      ? '轻声细语为你解答中 · 轻点小鹿可打断'
      : '元气满满为你揭秘中 · 轻点小鹿可打断'
    : '正在专注聆听你的问题 · 点击或输入即可提问';

  return (
    <section className="view-enter pb-28">
      <header className="flex items-center justify-between px-5 py-3 bg-surface/85 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300">
        <button
          type="button"
          className="w-10 h-10 rounded-full btn-3d-ceramic flex items-center justify-center text-secondary"
          onClick={() => onNavigate('view-player')}
          aria-label="返回随身听"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[20px]">
            radio
          </span>
        </button>
        <div className="text-center">
          <h1 className="text-base font-extrabold tracking-tight">
            AI 语音互动
          </h1>
          <p className="text-[10px] font-semibold text-on-surface-variant">
            小鹿电台姐姐 ·{' '}
            {aiStyle === 'gentle' ? '温柔甜美音色' : '好奇活力音色'}
          </p>
        </div>
        <button
          type="button"
          className="px-3.5 h-9 rounded-full btn-3d-ceramic text-xs font-bold text-on-surface-variant hover:text-on-surface"
          onClick={clearAiChat}
        >
          清空
        </button>
      </header>

      <div className="px-5 pt-2 flex flex-col items-center space-y-4">
        {/* Carved Segmented Speaking Style Switcher */}
        <div className="surface-recessed rounded-full p-1 flex items-center gap-1">
          <button
            type="button"
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
              aiStyle === 'gentle'
                ? 'btn-3d-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            onClick={() => {
              onChangeStyle('gentle');
              onShowToast('已切换为：温柔哄睡风格');
            }}
          >
            温柔哄睡
          </button>
          <button
            type="button"
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
              aiStyle === 'explore'
                ? 'btn-3d-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
            onClick={() => {
              onChangeStyle('explore');
              onShowToast('已切换为：活泼探索风格');
            }}
          >
            活泼探索
          </button>
        </div>

        {/* Sculpted Halo Stage around Deer Avatar */}
        <button
          type="button"
          className="relative w-40 h-40 flex items-center justify-center my-0.5 cursor-pointer select-none focus-visible:outline-none group"
          onClick={toggleDeerState}
          aria-label="切换小鹿聆听或解答状态"
        >
          <div className="absolute inset-0 rounded-full border border-secondary/30 pulse-ring" />
          <div
            className="absolute inset-2.5 rounded-full border border-primary/25 pulse-ring"
            style={{ animationDelay: '0.65s' }}
          />
          <div className="absolute inset-4 rounded-full bg-gradient-to-br from-secondary-soft via-surface-low to-primary-soft opacity-95 shadow-inner" />

          <div
            className={`relative w-28 h-28 rounded-full p-1.5 bg-gradient-to-b from-white to-[#e3eee8] dark:from-[#2c3a35] dark:to-[#18211e] shadow-[0_16px_32px_-8px_rgba(20,44,36,0.24)] ${
              isDeerSpeaking || isLoadingAi ? 'deer-speaking' : 'deer-listening'
            }`}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-b from-[#edf7f3] via-[#f8f4ed] to-[#f4e4d7] dark:from-[#24332e] dark:via-[#2a2723] dark:to-[#332721] flex items-center justify-center relative">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="deerFace" cx="42%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#f8dec2" />
                    <stop offset="60%" stopColor="#e5b486" />
                    <stop offset="100%" stopColor="#c98c5b" />
                  </radialGradient>
                  <radialGradient id="deerMuzzle" cx="45%" cy="35%" r="60%">
                    <stop offset="0%" stopColor="#fff9f2" />
                    <stop offset="100%" stopColor="#f2dcc6" />
                  </radialGradient>
                  <linearGradient id="headphoneBand" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2f856d" />
                    <stop offset="50%" stopColor="#49a88d" />
                    <stop offset="100%" stopColor="#266e5a" />
                  </linearGradient>
                  <linearGradient id="earCup" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#f38867" />
                    <stop offset="100%" stopColor="#d65836" />
                  </linearGradient>
                  <radialGradient id="cheekBlush" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#f28466" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#f28466" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="60" cy="64" r="46" fill="#ffffff" fillOpacity="0.28" />
                <path
                  d="M44 37 C40 24, 34 19, 28 16 M38 25 C42 20, 44 17, 45 14"
                  stroke="#b57d52"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M76 37 C80 24, 86 19, 92 16 M82 25 C78 20, 76 17, 75 14"
                  stroke="#b57d52"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M25 63 C25 32, 95 32, 95 63"
                  stroke="url(#headphoneBand)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <ellipse cx="29" cy="52" rx="11" ry="6.5" transform="rotate(-24 29 52)" fill="#d89d6d" />
                <ellipse cx="30" cy="52" rx="6.5" ry="3.5" transform="rotate(-24 30 52)" fill="#fae3d2" />
                <ellipse cx="91" cy="52" rx="11" ry="6.5" transform="rotate(24 91 52)" fill="#d89d6d" />
                <ellipse cx="90" cy="52" rx="6.5" ry="3.5" transform="rotate(24 90 52)" fill="#fae3d2" />
                <path
                  d="M28 118 C32 95, 44 89, 60 89 C76 89, 88 95, 92 118 Z"
                  fill="#2f856d"
                />
                <path
                  d="M48 90 Q60 99 72 90"
                  stroke="#e2f4ed"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <ellipse cx="60" cy="64" rx="28" ry="26" fill="url(#deerFace)" />
                <circle cx="52" cy="46" r="2.2" fill="#fff7ee" fillOpacity="0.85" />
                <circle cx="60" cy="43.5" r="2.6" fill="#fff7ee" fillOpacity="0.9" />
                <circle cx="68" cy="46" r="2.2" fill="#fff7ee" fillOpacity="0.85" />
                <ellipse cx="60" cy="74" rx="16" ry="12" fill="url(#deerMuzzle)" />
                <circle cx="42" cy="70" r="7.5" fill="url(#cheekBlush)" />
                <circle cx="78" cy="70" r="7.5" fill="url(#cheekBlush)" />
                <circle cx="48" cy="62" r="3.6" fill="#231f1d" />
                <circle cx="49.2" cy="60.8" r="1.2" fill="#ffffff" />
                <circle cx="72" cy="62" r="3.6" fill="#231f1d" />
                <circle cx="73.2" cy="60.8" r="1.2" fill="#ffffff" />
                <ellipse cx="60" cy="69.5" rx="4.4" ry="3.1" fill="#4f3427" />
                <ellipse cx="58.8" cy="68.6" rx="1.3" ry="0.7" fill="#ffffff" fillOpacity="0.55" />
                <path
                  d="M54.5 75.5 Q60 79.8 65.5 75.5"
                  stroke="#5b3d2e"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  fill="none"
                />
                <rect x="20" y="55" width="11" height="20" rx="5.5" fill="url(#earCup)" />
                <rect x="89" y="55" width="11" height="20" rx="5.5" fill="url(#earCup)" />
                <path
                  d="M93 73 C91 81, 80 83, 72 80"
                  stroke="#2f4a41"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="71" cy="80" r="3" fill="#287a64" />
              </svg>
            </div>
          </div>

          <div
            className={`absolute -bottom-1 glass-float rounded-full px-3.5 py-1.5 flex items-center gap-1 ${
              isDeerSpeaking || isListeningMic || isLoadingAi ? '' : 'eq-paused'
            }`}
          >
            <span className="w-1 h-3 bg-secondary rounded-full eq-bar" />
            <span
              className="w-1 h-4 bg-primary rounded-full eq-bar"
              style={{ animationDelay: '0.2s' }}
            />
            <span
              className="w-1 h-3 bg-secondary rounded-full eq-bar"
              style={{ animationDelay: '0.4s' }}
            />
          </div>
        </button>

        <p
          className={`text-xs font-bold tracking-tight ${
            isDeerSpeaking || isListeningMic ? 'text-primary' : 'text-secondary'
          }`}
        >
          {statusMessage}
        </p>

        {/* Conversation Area or Empty State */}
        {hasChat ? (
          <div className="w-full space-y-3">
            <div className="w-full flex justify-end">
              <div className="btn-3d-mint rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[85%]">
                <p className="text-[11px] font-bold text-secondary mb-0.5">
                  我的提问
                </p>
                <p className="text-sm font-bold text-on-surface">{question}</p>
              </div>
            </div>

            <div className="w-full surface-3d rounded-[22px] p-4 space-y-2 transition-colors duration-300">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-primary flex items-center gap-1.5">
                  <span aria-hidden="true" className="material-symbols-outlined text-base">
                    volume_up
                  </span>
                  小鹿电台姐姐说
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant">
                  {isLoadingAi ? '思考中...' : 'AI 实时伴读'}
                </span>
              </div>

              {isLoadingAi ? (
                <div className="flex items-center gap-2 py-2 text-xs text-on-surface-variant">
                  <span className="w-2 h-2 rounded-full bg-secondary animate-bounce" />
                  <span
                    className="w-2 h-2 rounded-full bg-primary animate-bounce"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-secondary animate-bounce"
                    style={{ animationDelay: '0.3s' }}
                  />
                  <span>正在组织温柔的小故事回答...</span>
                </div>
              ) : aiError ? (
                <p className="text-xs leading-relaxed text-primary font-semibold">
                  {aiError}
                </p>
              ) : (
                <p className="text-[14px] leading-relaxed text-on-surface">
                  {answer}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full surface-3d rounded-3xl p-6 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl surface-recessed flex items-center justify-center text-2xl">
              🦌
            </div>
            <p className="text-sm font-bold text-on-surface">还没有对话哦</p>
            <p className="text-xs text-on-surface-variant">
              轻点下方趣味问题，或在输入框自由向小鹿姐姐提问吧
            </p>
          </div>
        )}

        {/* Real Custom Question Input Bar */}
        <form
          onSubmit={handleSubmitCustom}
          className="w-full surface-recessed rounded-2xl p-1.5 flex items-center gap-2"
        >
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            maxLength={200}
            disabled={isLoadingAi}
            placeholder="输入任何问题，比如：月亮为什么跟着我走？"
            aria-label="向小鹿姐姐提问"
            className="flex-1 bg-transparent px-3 py-2 text-xs font-semibold text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            disabled={isLoadingAi || !customInput.trim()}
            className="btn-3d-primary px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 disabled:opacity-45"
          >
            提问
          </button>
        </form>

        {/* Quick Question Buttons */}
        <div className="w-full space-y-2">
          <p className="text-[11px] font-bold text-on-surface-variant px-0.5">
            试试这样问小鹿
          </p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(AI_QA_BANK) as Array<keyof typeof AI_QA_BANK>).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  disabled={isLoadingAi}
                  className="btn-3d-ceramic px-3.5 py-2 rounded-2xl text-xs font-semibold text-on-surface hover:text-primary transition disabled:opacity-50"
                  onClick={() => askQuickQuestion(key)}
                >
                  {AI_QA_BANK[key].emoji} {AI_QA_BANK[key].label}
                </button>
              )
            )}
          </div>
        </div>

        {/* Collapsible Conversation History Panel for Parents */}
        <div className="w-full surface-3d rounded-2xl overflow-hidden transition-colors duration-300">
          <button
            type="button"
            aria-expanded={historyOpen}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-surface-container/40 transition"
            onClick={() => setHistoryOpen((o) => !o)}
          >
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="material-symbols-outlined text-base text-secondary">
                history
              </span>
              <span className="text-xs font-extrabold text-on-surface">
                对话记录（家长查看）
              </span>
              <span className="text-[11px] font-semibold text-on-surface-variant">
                · {history.length}条
              </span>
            </div>
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-lg text-on-surface-variant transition-transform duration-200"
              style={{
                transform: historyOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            >
              expand_more
            </span>
          </button>

          {historyOpen && (
            <div className="px-4 pb-3 pt-1 space-y-2 border-t border-outline/70">
              {history.length === 0 ? (
                <p className="text-xs text-on-surface-variant text-center py-2">
                  暂无问答记录
                </p>
              ) : (
                history.map((item, i) => (
                  <div
                    key={`${item.q}-${i}`}
                    className="flex items-center justify-between py-1.5 border-b border-outline/40 last:border-none"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold text-on-surface truncate">
                        “{item.q}”
                      </p>
                      <p className="text-[10px] text-on-surface-variant">
                        {item.time} · {item.style}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined text-sm text-primary shrink-0"
                    >
                      chat_bubble_outline
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Buttons */}
        <div className="w-full flex items-center gap-3 pt-1">
          <button
            type="button"
            className="btn-3d-ceramic px-4 py-3 rounded-2xl flex flex-col items-center justify-center text-xs font-bold text-on-surface shrink-0"
            onClick={() => onNavigate('view-player')}
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-xl text-secondary mb-0.5"
            >
              menu_book
            </span>
            <span>返回故事</span>
          </button>
          <button
            type="button"
            disabled={isLoadingAi}
            className="btn-3d-primary flex-1 py-3 px-5 rounded-2xl flex items-center justify-center gap-3 disabled:opacity-55"
            onClick={handleVoiceInput}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-2xl">
              {isListeningMic ? 'graphic_eq' : 'mic'}
            </span>
            <div className="text-left">
              <p className="text-sm font-extrabold leading-tight">
                {isListeningMic ? '正在聆听中 · 点击结束' : '点击语音提问'}
              </p>
              <p className="text-[11px] opacity-90">
                支持中文语音识别与实时 AI 解答
              </p>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
