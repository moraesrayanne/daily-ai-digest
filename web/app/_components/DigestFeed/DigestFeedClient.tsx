'use client';

import { useMemo, useState } from 'react';
import { DigestCard } from '@/components/DigestCard';
import { DateRail } from '../DateRail/DateRail';
import { ScrollTopButton } from '../ScrollTopButton/ScrollTopButton';
import { DigestListItem, DigestTitleItem } from '@/types/digest';
import { SOURCE_COLORS, SOURCE_LABELS, DEFAULT_SOURCE_COLOR } from '@/styles/tokens';
import {
  FiltersBar,
  SearchWrapper,
  SearchIcon,
  SearchInput,
  ClearButton,
  SourceChips,
  Chip,
  ChipDot,
  EmptyState,
  EmptyTitle,
} from './DigestFeedClient.styles';

const MAX_DEFAULT_TITLES = 5;
const MAX_MATCH_TITLES = 8;

export function DigestFeedClient({ digests }: { digests: DigestListItem[] }) {
  const [query, setQuery] = useState('');
  const [activeSource, setActiveSource] = useState<string | null>(null);

  const availableSources = useMemo(() => {
    const set = new Set<string>();
    digests.forEach((d) => d.titles.forEach((t) => set.add(t.source)));
    return Array.from(set);
  }, [digests]);

  const isFiltering = query.trim().length > 0 || activeSource !== null;

  const filtered = useMemo(() => {
    if (!isFiltering) {
      return digests.map((digest) => ({ digest, matched: null as DigestTitleItem[] | null }));
    }

    const q = query.trim().toLowerCase();
    return digests
      .map((digest) => ({
        digest,
        matched: digest.titles.filter(
          (t) =>
            (!q || t.title.toLowerCase().includes(q)) &&
            (!activeSource || t.source === activeSource)
        ),
      }))
      .filter(({ matched }) => (matched as DigestTitleItem[]).length > 0);
  }, [digests, isFiltering, query, activeSource]);

  return (
    <div>
      {!isFiltering && <DateRail digests={digests} />}

      <FiltersBar>
        <SearchWrapper>
          <SearchIcon>
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
              <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.4" />
              <path
                d="M10.5 10.5L13.5 13.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </SearchIcon>
          <SearchInput
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título..."
            aria-label="Buscar artigos por título"
          />
          {query && (
            <ClearButton onClick={() => setQuery('')} aria-label="Limpar busca">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </ClearButton>
          )}
        </SearchWrapper>

        {availableSources.length > 1 && (
          <SourceChips>
            <Chip $active={activeSource === null} onClick={() => setActiveSource(null)}>
              Todas as fontes
            </Chip>
            {availableSources.map((source) => (
              <Chip
                key={source}
                $active={activeSource === source}
                onClick={() => setActiveSource(activeSource === source ? null : source)}
              >
                <ChipDot $color={SOURCE_COLORS[source]?.color ?? DEFAULT_SOURCE_COLOR.color} />
                {SOURCE_LABELS[source] ?? source}
              </Chip>
            ))}
          </SourceChips>
        )}
      </FiltersBar>

      {filtered.length === 0 ? (
        <EmptyState>
          <EmptyTitle>Nenhum resultado</EmptyTitle>
          {!isFiltering ? (
            'Nenhum digest publicado ainda.'
          ) : query.trim() ? (
            <>Nenhum artigo encontrado para &quot;{query.trim()}&quot;.</>
          ) : (
            'Nenhum artigo encontrado para esse filtro.'
          )}
        </EmptyState>
      ) : (
        <div>
          {filtered.map(({ digest, matched }, i) => {
            const titlesPool = matched ?? digest.titles;
            const maxTitles = matched ? MAX_MATCH_TITLES : MAX_DEFAULT_TITLES;
            const displayTitles = titlesPool.slice(0, maxTitles);
            const remainingCount = titlesPool.length - displayTitles.length;
            const moreLabel = matched ? 'correspondências neste dia' : 'mais artigos';
            return (
              <DigestCard
                key={digest.date}
                digest={digest}
                index={i}
                displayTitles={displayTitles}
                remainingCount={remainingCount}
                moreLabel={moreLabel}
                highlightQuery={query.trim() || undefined}
              />
            );
          })}
        </div>
      )}

      <ScrollTopButton />
    </div>
  );
}
