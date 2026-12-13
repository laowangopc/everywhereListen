# 故事随身听 — 国内 DeepSeek + Android APK 打包指南（Capacitor）

本项目已完成 **Capacitor Android** 混合原生工程接入，并针对国内使用环境完成了以下适配：
- **国内 DeepSeek 大模型支持**：后端 `server.ts` 优先读取 `DEEPSEEK_API_KEY`（兼容 OpenAI 协议接口，也可按需换成通义千问、豆包等国内模型的 HTTPS 地址）。
- **图标与字体全离线本地打包**：已移除所有 Google Fonts 外链，Material Symbols 图标字体与数字/英文字体直接打包进 APK，国内无外网环境也能秒开显示。
- **安卓原生能力**：原生中文 TTS 语音合成、触感震动、日夜/熄屏状态栏联动、实体返回键退后台保活、月度成长报告保存/原生分享，以及在 APK 内自动隐藏网页版 PWA 安装提示。

---

## 第一步：部署国内后端（用于「小鹿电台」AI 实时问答）

在你的国内服务器（阿里云/腾讯云/华为云等）部署本项目后端，只需配置以下环境变量（切勿把 Key 写进前端或 APK）：

```env
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=你的DeepSeek密钥
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
APP_URL=https://你的服务器域名
```

启动服务：
```bash
npm install
npm run build
NODE_ENV=production npm start
```

> 服务端 `/api/*` 已自动按白名单放行 Capacitor Android（`https://localhost`）跨域访问；可通过 `GET /api/health` 查看 `aiProvider` 与 `aiConfigured` 状态。

---

## 第二步：本地打包生成 Android APK

### 1. 准备工作
- 安装 **Node.js 20+**
- 安装 **Android Studio**（内置 Android SDK 与 JDK 17/21）

### 2. 配置 APK 指向你的国内服务器
在本地项目根目录新建 `.env.local`（仅填公开的线上服务域名，不要放任何密钥）：

```env
VITE_API_BASE_URL=https://你的服务器域名
```

### 3. 同步前端离线包到 Android 工程

```bash
npm install
npm run cap:sync
```

### 4. 编译生成 APK

- **Android Studio（推荐）**：执行 `npm run cap:open`（或直接打开 `android/` 目录）→ 顶部菜单选择 **Build → Build Bundle(s) / APK(s) → Build APK(s)**。
- **命令行出包**：执行 `npm run cap:build:apk`，生成的安装包位于 `android/app/build/outputs/apk/debug/app-debug.apk`。
