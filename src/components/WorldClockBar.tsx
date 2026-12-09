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
): { time: string; date: string } {
  try {
    const timeFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      ...(showSeconds ? { second: '2-digit' } : {}),
      hour12,
    });

    const dateFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    return {
      time: timeFormatter.format(now),
      date: dateFormatter.format(now),
    };
  } catch {
    return {
      time: now.toISOString().slice(11, 19),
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
      aria-label="Live world digital clocks"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-3 divide-x divide-[#DED5C3] dark:divide-[#181C24]">
          {config.zones.slice(0, 3).map((zone) => {
            const { time, date } = formatZoneReadout(
              now,
              zone.timeZone,
              config.hour12,
              config.showSeconds
            );

            return (
              <div
                key={zone.id}
                className="py-2 px-1.5 sm:px-4 flex flex-col items-center justify-center text-center min-w-0"
              >
                <span className="text-[11px] sm:text-xs font-medium text-[#8A6820] dark:text-[#C4A35A] leading-tight truncate max-w-full">
                  {zone.label}
                </span>
                <span className="mt-0.5 text-xs sm:text-sm font-mono font-medium tabular-nums text-[#161513] dark:text-[#E8DFC8] leading-tight whitespace-nowrap">
                  {time}
                </span>
                <span className="mt-0.5 text-[10px] sm:text-[11px] font-mono tabular-nums text-[#5A5347] dark:text-[#8F8674] leading-tight whitespace-nowrap">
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
