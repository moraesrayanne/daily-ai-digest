'use client';

import styled from 'styled-components';

export const Rail = styled.div`
  position: sticky;
  top: 60px;
  z-index: 90;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding: 10px 0;
  margin: 0 -24px;
  padding-left: 24px;
  padding-right: 24px;
  background: rgba(249, 248, 245, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  [data-dark='1'] & {
    background: rgba(26, 25, 23, 0.92);
  }
`;

export const Pill = styled.button<{ $active: boolean }>`
  flex-shrink: 0;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? 'var(--accent)' : 'var(--border)')};
  background: ${(p) => (p.$active ? 'var(--accent)' : 'transparent')};
  color: ${(p) => (p.$active ? '#fff' : 'var(--text-secondary)')};
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: var(--accent);
  }
`;
