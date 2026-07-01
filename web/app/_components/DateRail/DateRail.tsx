'use client';

import { useEffect, useRef, useState } from 'react';
import { DigestListItem } from '@/types/digest';
import { MONTHS_SHORT } from '@/lib/formatDate';
import { Rail, Pill } from './DateRail.styles';

export function DateRail({ digests }: { digests: DigestListItem[] }) {
  const [activeDate, setActiveDate] = useState(digests[0]?.date);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elements = digests
      .map((d) => document.getElementById(`digest-${d.date}`))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setActiveDate(visible[0].target.id.replace('digest-', ''));
        }
      },
      { rootMargin: '-120px 0px -70% 0px', threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [digests]);

  useEffect(() => {
    const activeEl = railRef.current?.querySelector(`[data-date="${activeDate}"]`);
    activeEl?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeDate]);

  function handleClick(date: string) {
    document
      .getElementById(`digest-${date}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (digests.length < 2) return null;

  return (
    <Rail ref={railRef} aria-label="Atalho para pular entre digests">
      {digests.map((digest) => {
        const [, month, day] = digest.date.split('-').map(Number);
        return (
          <Pill
            key={digest.date}
            type="button"
            data-date={digest.date}
            $active={digest.date === activeDate}
            onClick={() => handleClick(digest.date)}
          >
            {String(day).padStart(2, '0')} {MONTHS_SHORT[month - 1]}
          </Pill>
        );
      })}
    </Rail>
  );
}
