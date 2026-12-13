import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WEEKLY_LISTENING_DATA } from '../data/stories';
import { WeeklyListeningPoint, WeeklyPeriod } from '../types';
import { summarizeWeeklyListening } from '../utils/storyLogic';

interface WeeklyListeningChartProps {
  dailyLimit: number;
  onOpenReportModal: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: WeeklyListeningPoint }>;
  dailyLimit: number;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  dailyLimit,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const withinLimit = item.minutes <= dailyLimit;

  return (
    <div className="surface-3d rounded-2xl px-3 py-2.5 text-left min-w-[146px] shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-on-surface">
          {item.day}
        </span>
        <span className="text-[10px] font-semibold text-on-surface-variant tabular-nums">
          {item.bedtime} 入睡伴读
        </span>
      </div>
      <div className="flex items-baseline gap-1.5 mt-1">
        <span className="text-base font-extrabold text-primary tabular-nums">
          {item.minutes}
        </span>
        <span className="text-[11px] font-bold text-on-surface-variant">
          分钟
        </span>
        <span
          className={`ml-auto text-[10px] font-bold ${
            withinLimit ? 'text-secondary' : 'text-primary'
          }`}
        >
          {withinLimit ? '护耳达标' : '超出上限'}
        </span>
      </div>
      <p className="text-[11px] text-on-surface-variant truncate mt-1 pt-1 border-t border-outline/60">
        {item.topStory}
      </p>
    </div>
  );
};

export const WeeklyListeningChart: React.FC<WeeklyListeningChartProps> = ({
  dailyLimit,
  onOpenReportModal,
}) => {
  const [period, setPeriod] = useState<WeeklyPeriod>('thisWeek');
  const data = WEEKLY_LISTENING_DATA[period];
  const stats = summarizeWeeklyListening(data, dailyLimit);
  const yMax = Math.max(55, dailyLimit + 10, stats.peakMinutes + 10);

  return (
    <div className="surface-3d rounded-[26px] p-4 space-y-3.5 transition-colors duration-300">
      {/* Header & Period Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-2xl btn-3d-mint text-secondary flex items-center justify-center shrink-0">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[21px]"
            >
              monitoring
            </span>
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-on-surface truncate">
              睡前故事收听趋势
            </h3>
            <p className="text-[11px] text-on-surface-variant">
              每日伴读时长 · 护耳上限 {dailyLimit} 分钟
            </p>
          </div>
        </div>

        <div
          className="surface-recessed rounded-full p-0.5 flex items-center shrink-0"
          role="group"
          aria-label="切换统计周期"
        >
          <button
            type="button"
            onClick={() => setPeriod('thisWeek')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition whitespace-nowrap ${
              period === 'thisWeek'
                ? 'btn-3d-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            本周
          </button>
          <button
            type="button"
            onClick={() => setPeriod('lastWeek')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition whitespace-nowrap ${
              period === 'lastWeek'
                ? 'btn-3d-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            上周
          </button>
        </div>
      </div>

      {/* Compact 3-Column Tabular Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="surface-recessed rounded-2xl px-2.5 py-2 text-center">
          <p className="text-[10px] font-semibold text-on-surface-variant">
            累计收听
          </p>
          <p className="text-sm font-extrabold text-primary mt-0.5 tabular-nums">
            {stats.totalMinutes}
            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">
              分
            </span>
          </p>
        </div>
        <div className="surface-recessed rounded-2xl px-2.5 py-2 text-center">
          <p className="text-[10px] font-semibold text-on-surface-variant">
            日均伴读
          </p>
          <p className="text-sm font-extrabold text-secondary mt-0.5 tabular-nums">
            {stats.avgMinutes}
            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">
              分/天
            </span>
          </p>
        </div>
        <div className="surface-recessed rounded-2xl px-2.5 py-2 text-center">
          <p className="text-[10px] font-semibold text-on-surface-variant">
            护耳达标
          </p>
          <p className="text-sm font-extrabold text-on-surface mt-0.5 tabular-nums">
            {stats.withinLimitDays}
            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">
              /{data.length} 天
            </span>
          </p>
        </div>
      </div>

      {/* Recharts Smooth Area Trend Chart */}
      <div
        className="w-full h-[182px] pt-1"
        data-testid="weekly-listening-chart"
        aria-label="宝宝每周睡前故事收听时长趋势图表"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 8, left: -24, bottom: 0 }}
          >
            <defs>
              <linearGradient id="storyTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--c-secondary)"
                  stopOpacity={0.34}
                />
                <stop
                  offset="60%"
                  stopColor="var(--c-primary-accent)"
                  stopOpacity={0.14}
                />
                <stop
                  offset="100%"
                  stopColor="var(--c-primary)"
                  stopOpacity={0.01}
                />
              </linearGradient>
              <linearGradient
                id="storyTrendStroke"
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <stop offset="0%" stopColor="var(--c-secondary)" />
                <stop offset="100%" stopColor="var(--c-primary)" />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="var(--c-outline)"
              strokeDasharray="3 3"
              vertical={false}
              opacity={0.7}
            />

            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{
                fill: 'var(--c-on-surface-variant)',
                fontSize: 11,
                fontWeight: 600,
              }}
              dy={6}
            />

            <YAxis
              domain={[0, yMax]}
              axisLine={false}
              tickLine={false}
              tickCount={4}
              tick={{
                fill: 'var(--c-on-surface-variant)',
                fontSize: 10,
                fontWeight: 600,
              }}
              tickFormatter={(v) => `${v}m`}
            />

            <Tooltip
              content={<ChartTooltip dailyLimit={dailyLimit} />}
              cursor={{
                stroke: 'var(--c-secondary)',
                strokeWidth: 1.5,
                strokeDasharray: '3 3',
              }}
            />

            <ReferenceLine
              y={dailyLimit}
              stroke="var(--c-primary)"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
              label={{
                value: `上限 ${dailyLimit}m`,
                position: 'insideTopRight',
                fill: 'var(--c-primary)',
                fontSize: 10,
                fontWeight: 700,
              }}
            />

            <Area
              type="monotone"
              dataKey="minutes"
              stroke="url(#storyTrendStroke)"
              strokeWidth={3}
              fill="url(#storyTrendFill)"
              dot={{
                r: 3.5,
                fill: 'var(--c-surface-low)',
                stroke: 'var(--c-secondary)',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 5.5,
                fill: 'var(--c-primary)',
                stroke: 'var(--c-surface-low)',
                strokeWidth: 2.5,
              }}
              animationDuration={450}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Insight & Report Detail Trigger */}
      <div className="pt-2.5 border-t border-outline/70 flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-on-surface-variant truncate">
          峰值：{stats.peakDay} {stats.peakMinutes} 分钟 · 共{' '}
          {stats.totalHoursLabel} 小时
        </p>
        <button
          type="button"
          onClick={onOpenReportModal}
          className="text-xs font-bold text-secondary hover:text-primary inline-flex items-center gap-0.5 shrink-0 transition"
        >
          <span>偏好分布</span>
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-base"
          >
            chevron_right
          </span>
        </button>
      </div>
    </div>
  );
};
