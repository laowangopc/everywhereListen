import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = '应用遇到了一点小波折，请点击下方重新加载。';
    if (error?.message?.includes('Missing or insufficient permissions')) {
      friendly = '云端数据访问权限校验未通过，请重新登录家长账号后再试。';
    } else if (error?.message?.includes('Quota exceeded')) {
      friendly = '今日云端同步额度已满，明日自动恢复，您仍可继续本地收听故事。';
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary] Uncaught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 studio-backdrop">
          <div className="surface-3d rounded-[28px] p-6 max-w-sm w-full text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl surface-recessed flex items-center justify-center text-3xl">
              🦌
            </div>
            <h1 className="text-base font-extrabold text-on-surface">
              小鹿电台需要休息一下
            </h1>
            <p className="text-xs leading-relaxed text-on-surface-variant">
              {this.state.message}
            </p>
            <button
              type="button"
              className="btn-3d-primary w-full py-3 rounded-2xl text-xs font-extrabold"
              onClick={() => window.location.reload()}
            >
              重新打开故事随身听
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
