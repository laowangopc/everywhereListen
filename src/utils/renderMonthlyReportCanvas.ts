import { MonthlyGrowthReport } from './monthlyReportLogic';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawRedFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  const petalDist = radius * 0.62;
  const petalR = radius * 0.48;
  const colors = ['#ef6d4d', '#e55c3a', '#f27a58', '#e55c3a', '#ef6d4d'];
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    ctx.beginPath();
    ctx.fillStyle = colors[i];
    ctx.arc(
      cx + Math.cos(angle) * petalDist,
      cy + Math.sin(angle) * petalDist,
      petalR,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.beginPath();
  ctx.fillStyle = '#ffd466';
  ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.fillStyle = '#fff8dc';
  ctx.arc(cx - radius * 0.12, cy - radius * 0.12, radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) {
        break;
      }
    } else {
      current = test;
    }
  }
  if (current.length > 0) {
    let tail = current;
    const consumed = lines.join('').length + current.length;
    if (consumed < text.length) {
      while (
        tail.length > 1 &&
        ctx.measureText(`${tail}…`).width > maxWidth
      ) {
        tail = tail.slice(0, -1);
      }
      tail = `${tail}…`;
    }
    lines.push(tail);
  }
  return lines;
}

/**
 * Renders a crisp 780x1264 porcelain-mint & warm-coral commemorative PNG report
 * card using HTML5 Canvas 2D so parents can preview and save directly to album.
 */
export function renderMonthlyReportToDataUrl(
  report: MonthlyGrowthReport
): string {
  const W = 780;
  const H = 1264;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const fontStack =
    '"Plus Jakarta Sans", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif';

  // 1. Fresh Porcelain-Mint Studio Backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#eef7f3');
  bg.addColorStop(0.55, '#e2f1ea');
  bg.addColorStop(1, '#f7ece5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft studio light halos
  const halo1 = ctx.createRadialGradient(140, 140, 10, 140, 140, 290);
  halo1.addColorStop(0, 'rgba(255,255,255,0.85)');
  halo1.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo1;
  ctx.fillRect(0, 0, W, H);

  const halo2 = ctx.createRadialGradient(660, 1060, 20, 660, 1060, 320);
  halo2.addColorStop(0, 'rgba(238,121,88,0.16)');
  halo2.addColorStop(1, 'rgba(238,121,88,0)');
  ctx.fillStyle = halo2;
  ctx.fillRect(0, 0, W, H);

  // 2. Sculpted Main Ceramic Poster Card
  const cardX = 36;
  const cardY = 36;
  const cardW = W - 72;
  const cardH = H - 72;

  ctx.save();
  ctx.shadowColor = 'rgba(20, 44, 36, 0.14)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  cardGrad.addColorStop(0, '#ffffff');
  cardGrad.addColorStop(1, '#f8fbf9');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.strokeStyle = 'rgba(210, 224, 218, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Top Emerald-to-Mint Hero Banner inside Card
  const heroX = cardX + 28;
  const heroY = cardY + 28;
  const heroW = cardW - 56;
  const heroH = 228;

  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 30);
  const heroGrad = ctx.createLinearGradient(heroX, heroY, heroX + heroW, heroY + heroH);
  heroGrad.addColorStop(0, '#287a64');
  heroGrad.addColorStop(0.65, '#349278');
  heroGrad.addColorStop(1, '#4ba78c');
  ctx.fillStyle = heroGrad;
  ctx.fill();

  // Decorative translucent glow ring & sparkle dots on hero banner (separate paths)
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(heroX + heroW - 86, heroY + 114, 64, 0, Math.PI * 2);
  ctx.fill();

  const sparkles: Array<[number, number, number]> = [
    [heroX + heroW - 156, heroY + 46, 5],
    [heroX + heroW - 34, heroY + 186, 4.5],
    [heroX + heroW - 168, heroY + 178, 3.5],
  ];
  ctx.globalAlpha = 0.32;
  sparkles.forEach(([sx, sy, sr]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Flower medallion on right side of hero banner
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.beginPath();
  ctx.arc(heroX + heroW - 86, heroY + 114, 46, 0, Math.PI * 2);
  ctx.fill();
  drawRedFlower(ctx, heroX + heroW - 86, heroY + 114, 28);
  ctx.restore();

  // Hero Text
  ctx.fillStyle = 'rgba(226, 244, 237, 0.92)';
  ctx.font = `700 20px ${fontStack}`;
  ctx.fillText('故事随身听 · 月度成长纪念卡', heroX + 34, heroY + 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 35px ${fontStack}`;
  ctx.fillText(`${report.monthLabel} 睡眠成长报告`, heroX + 34, heroY + 116);

  ctx.fillStyle = 'rgba(244, 252, 249, 0.92)';
  ctx.font = `600 22px ${fontStack}`;
  ctx.fillText(
    `${report.familyName}  ·  护耳上限 ${report.dailyLimit} 分钟/天`,
    heroX + 34,
    heroY + 166
  );

  // Subtle decorative divider dot line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText(
    `本月累计晚安伴读约 ${report.estimatedMonthMinutes} 分钟`,
    heroX + 34,
    heroY + 202
  );

  // 4. 2x2 Sculpted KPI Tiles
  const kpiY = heroY + heroH + 28;
  const kpiGap = 18;
  const kpiW = (heroW - kpiGap) / 2;
  const kpiH = 122;

  const kpis = [
    {
      label: '本月获得小红花',
      value: `${report.monthFlowers}`,
      unit: '朵',
      color: '#d95b38',
      tint: '#fdf2ee',
    },
    {
      label: '连续好眠打卡',
      value: `${report.currentStreak}`,
      unit: '天',
      color: '#287a64',
      tint: '#ebf6f1',
    },
    {
      label: '月均入睡时间',
      value: report.averageBedtime,
      unit: '',
      color: '#182521',
      tint: '#edf3f0',
    },
    {
      label: '乖乖入睡比例',
      value: `${report.sweetRatePct}`,
      unit: '%',
      color: '#287a64',
      tint: '#ebf6f1',
    },
  ];

  kpis.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = heroX + col * (kpiW + kpiGap);
    const y = kpiY + row * (kpiH + kpiGap);

    drawRoundedRect(ctx, x, y, kpiW, kpiH, 24);
    ctx.fillStyle = item.tint;
    ctx.fill();
    ctx.strokeStyle = 'rgba(205, 221, 214, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#5e726b';
    ctx.font = `700 19px ${fontStack}`;
    ctx.fillText(item.label, x + 24, y + 40);

    ctx.fillStyle = item.color;
    ctx.font = `800 44px ${fontStack}`;
    ctx.fillText(item.value, x + 24, y + 96);

    if (item.unit) {
      const valWidth = ctx.measureText(item.value).width;
      ctx.fillStyle = '#5e726b';
      ctx.font = `700 20px ${fontStack}`;
      ctx.fillText(item.unit, x + 32 + valWidth, y + 94);
    }
  });

  // 5. Favorite Story & Unlocked Badges Row
  const sectionY = kpiY + kpiH * 2 + kpiGap + 26;
  const favH = 104;
  drawRoundedRect(ctx, heroX, sectionY, heroW, favH, 24);
  ctx.fillStyle = '#edf4f1';
  ctx.fill();

  ctx.fillStyle = '#5e726b';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText('本月最爱晚安故事', heroX + 26, sectionY + 38);

  ctx.fillStyle = '#182521';
  ctx.font = `800 26px ${fontStack}`;
  const storyLine = wrapTextLines(ctx, report.topStoryTitle, heroW - 220, 1)[0];
  ctx.fillText(storyLine || report.topStoryTitle, heroX + 26, sectionY + 78);

  // Unlocked badges count on right
  const badgeText =
    report.unlockedBadges.length > 0
      ? `已点亮 ${report.unlockedBadges.length} 枚徽章`
      : '成就持续解锁中';
  ctx.fillStyle = '#d95b38';
  ctx.font = `800 18px ${fontStack}`;
  const bWidth = ctx.measureText(badgeText).width;
  ctx.fillText(badgeText, heroX + heroW - bWidth - 26, sectionY + 60);

  // Badge Chips Row
  let cursorY = sectionY + favH + 20;
  if (report.unlockedBadges.length > 0) {
    let chipX = heroX;
    report.unlockedBadges.forEach((badge) => {
      const label = `★ ${badge}`;
      ctx.font = `700 19px ${fontStack}`;
      const chipW = ctx.measureText(label).width + 34;
      drawRoundedRect(ctx, chipX, cursorY, chipW, 44, 16);
      ctx.fillStyle = '#e2f4ed';
      ctx.fill();
      ctx.strokeStyle = 'rgba(40, 122, 100, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#216652';
      ctx.fillText(label, chipX + 17, cursorY + 29);
      chipX += chipW + 12;
    });
    cursorY += 66;
  } else {
    cursorY += 10;
  }

  // 6. Warm Sleep Diary Highlights
  const diaryBoxH = 210;
  drawRoundedRect(ctx, heroX, cursorY, heroW, diaryBoxH, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(210, 224, 218, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#287a64';
  ctx.font = `800 20px ${fontStack}`;
  ctx.fillText('本月甜蜜睡前日记摘录', heroX + 26, cursorY + 40);

  if (report.highlightEntries.length === 0) {
    ctx.fillStyle = '#5e726b';
    ctx.font = `500 20px ${fontStack}`;
    ctx.fillText(
      '还没有写下本月日记哦，今晚打卡写一句宝宝的乖巧瞬间吧。',
      heroX + 26,
      cursorY + 95
    );
  } else {
    let entryY = cursorY + 76;
    report.highlightEntries.forEach((item) => {
      ctx.fillStyle = '#d95b38';
      ctx.font = `700 18px ${fontStack}`;
      ctx.fillText(
        `${item.dateLabel} · ${item.bedtime} · ${item.moodLabel}`,
        heroX + 26,
        entryY
      );
      entryY += 28;

      ctx.fillStyle = '#182521';
      ctx.font = `600 19px ${fontStack}`;
      const noteLines = wrapTextLines(ctx, `“${item.note}”`, heroW - 56, 2);
      noteLines.forEach((line) => {
        ctx.fillText(line, heroX + 26, entryY);
        entryY += 26;
      });
      entryY += 10;
    });
  }

  // 7. Little Deer Host Blessing Card
  const commentY = cursorY + diaryBoxH + 22;
  const commentH = 128;
  drawRoundedRect(ctx, heroX, commentY, heroW, commentH, 24);
  const warmGrad = ctx.createLinearGradient(
    heroX,
    commentY,
    heroX + heroW,
    commentY + commentH
  );
  warmGrad.addColorStop(0, '#fdf0eb');
  warmGrad.addColorStop(1, '#eaf6f1');
  ctx.fillStyle = warmGrad;
  ctx.fill();

  ctx.fillStyle = '#d95b38';
  ctx.font = `800 19px ${fontStack}`;
  ctx.fillText('小鹿电台姐姐月度寄语', heroX + 26, commentY + 36);

  ctx.fillStyle = '#182521';
  ctx.font = `600 19px ${fontStack}`;
  const blessingLines = wrapTextLines(ctx, report.warmComment, heroW - 56, 3);
  blessingLines.forEach((line, idx) => {
    ctx.fillText(line, heroX + 26, commentY + 68 + idx * 27);
  });

  // 8. Commemorative Footer (clean breathing room below blessing card)
  ctx.fillStyle = '#758a82';
  ctx.font = `600 17px ${fontStack}`;
  const footerText = '故事随身听 · 陪伴宝贝每一个甜甜梦乡';
  const footerW = ctx.measureText(footerText).width;
  ctx.fillText(footerText, (W - footerW) / 2, cardY + cardH - 26);

  return canvas.toDataURL('image/png');
}

/**
 * Converts a PNG data URL into a Blob for File sharing or download.
 */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
