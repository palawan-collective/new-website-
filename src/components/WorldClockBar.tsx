import React, { useEffect, useState } from 'react';
import { ClockConfig } from '../types/site';

interface WorldClockBarProps {
  config: ClockConfig;
}

function formatZoneReadout(
  now: Date,
  timeZone: string,
  hour12: boolean,
  showSeconds: boolean
): { time: string; meridiem: string; date: string } {
  try {
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      ...(showSeconds ? { second: '2-digit' } : {}),
      hour12,
    });

    const dateFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    let time = '';
    let meridiem = '';
    for (const part of timeFormatter.formatToParts(now)) {
      if (part.type === 'dayPeriod') meridiem = part.value;
      else time += part.value;
    }

    return { time: time.trim(), meridiem, date: dateFormatter.format(now) };
  } catch {
    return {
      time: now.toISOString().slice(11, 19),
      meridiem: '',
      date: now.toISOString().slice(0, 10),
    };
  }
}

export const WorldClockBar: React.FC<WorldClockBarProps> = ({ config }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!config.enabled) return;
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.enabled]);

  if (!config.enabled || config.zones.length === 0) return null;

  return (
    <div
      className="border-t border-[#DED5C3] dark:border-[#181C24] bg-[#ECE4D4] dark:bg-[#060607] transition-colors"
      aria-label="Live world clocks"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-3 divide-x divide-[#DED5C3] dark:divide-[#181C24]">
          {config.zones.slice(0, 3).map((zone) => {
            const { time, meridiem, date } = formatZoneReadout(
              now,
              zone.timeZone,
              config.hour12,
              config.showSeconds
            );

            return (
              <div
                key={zone.id}
                className="py-2.5 px-1.5 sm:px-4 flex flex-col items-center justify-center text-center min-w-0"
                aria-label={`${zone.label}: ${time} ${meridiem}`}
              >
                <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8A6820] dark:text-[#C4A35A] leading-tight truncate max-w-full">
                  {zone.label}
                </span>
                <span className="mt-1 flex items-baseline justify-center gap-1.5 leading-none whitespace-nowrap">
                  <span className="text-lg sm:text-[22px] font-semibold tabular-nums tracking-tight text-[#161513] dark:text-[#E8DFC8]">
                    {time}
                  </span>
                  {meridiem && (
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#D6001C] dark:text-[#E60023]">
                      {meridiem}
                    </span>
                  )}
                </span>
                <span className="mt-1 text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.12em] text-[#5A5347] dark:text-[#8F8674] leading-tight whitespace-nowrap">
                  {date}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
