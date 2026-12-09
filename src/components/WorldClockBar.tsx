import React, { useEffect, useState } from 'react';
import { ClockConfig } from '../types/site';

interface WorldClockBarProps {
  config: ClockConfig;
}

function formatZoneReadout(
  now: Date,
  timeZone: string,
  hour12: boolean,
  displaySeconds: boolean
): { time: string; meridiem: string; date: string } {
  try {
    const timeFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      ...(displaySeconds ? { second: '2-digit' } : {}),
      hour12,
    });

    const dateFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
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
    const precision = config.displaySeconds ? 1000 : 60000;
    let timer: number;
    const tick = () => {
      setNow(new Date());
      timer = window.setTimeout(tick, precision - Date.now() % precision);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [config.enabled, config.displaySeconds]);

  if (!config.enabled || config.zones.length === 0) return null;

  const zones = config.zones.slice(0, 3).map(zone => ({
    ...zone, ...formatZoneReadout(now, zone.timeZone, config.hour12, config.displaySeconds),
  }));
  return (
    <div aria-label="Live world clocks" className="border-y border-current/15">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 py-2 font-mono text-xs sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-6">
        <span className="block mb-1 sm:mb-0 opacity-75">{zones[0].date}</span>
        <div className="grid grid-cols-3 gap-x-2 sm:flex sm:flex-wrap sm:gap-x-6">
          {zones.map((zone, index) => (
            <span key={zone.id} className="flex flex-col items-start sm:flex-row sm:items-baseline sm:gap-2">
              <span className={index === 0 ? 'font-semibold' : ''}>
                {index === 0 && <span aria-hidden="true" className="mr-1 text-[#D6001C]">●</span>}
                <span className="sm:hidden">{zone.label === 'Palawan Island' ? 'Palawan' : zone.label}</span>
                <span className="hidden sm:inline">{zone.label}</span>
              </span>
              <span className="tabular-nums whitespace-nowrap">{zone.time} {zone.meridiem}</span>
              {zone.date !== zones[0].date && <small>{zone.date}</small>}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
