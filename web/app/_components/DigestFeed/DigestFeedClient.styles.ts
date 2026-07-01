'use client';

import styled from 'styled-components';

export const FiltersBar = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 0 4px;
`;

export const SearchWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

export const SearchIcon = styled.span`
  position: absolute;
  left: 14px;
  display: flex;
  color: var(--text-muted);
  pointer-events: none;
`;

export const SearchInput = styled.input`
  width: 100%;
  height: 40px;
  padding: 0 36px 0 40px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: 13.5px;
  outline: none;
  transition: border-color 0.15s;

  &::placeholder {
    color: var(--text-muted);
  }

  &:focus {
    border-color: var(--accent-mid);
  }
`;

export const ClearButton = styled.button`
  position: absolute;
  right: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: none;
  color: var(--text-muted);
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.15s;

  &:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }
`;

export const SourceChips = styled.div`
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

export const Chip = styled.button<{ $active: boolean }>`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? 'var(--accent)' : 'var(--border)')};
  background: ${(p) => (p.$active ? 'var(--accent)' : 'var(--bg-card)')};
  color: ${(p) => (p.$active ? '#fff' : 'var(--text-secondary)')};
  font-family: var(--font-sans);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;

  &:hover {
    border-color: var(--accent);
  }
`;

export const ChipDot = styled.span<{ $color: string }>`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${(p) => p.$color};
  flex-shrink: 0;
`;

export const EmptyState = styled.div`
  padding: 64px 0;
  text-align: center;
  color: var(--text-muted);
  font-size: 13.5px;
  animation: fadeIn 0.3s ease both;
`;

export const EmptyTitle = styled.p`
  font-family: var(--font-serif);
  font-size: 20px;
  color: var(--text-primary);
  margin-bottom: 6px;
`;
