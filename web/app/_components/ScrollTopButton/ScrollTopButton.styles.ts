'use client';

import styled from 'styled-components';

export const Button = styled.button<{ $visible: boolean }>`
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 80;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--border-strong);
  background: var(--bg-card);
  color: var(--text-secondary);
  box-shadow: var(--shadow-md);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  pointer-events: ${(p) => (p.$visible ? 'auto' : 'none')};
  transform: ${(p) => (p.$visible ? 'translateY(0)' : 'translateY(8px)')};
  transition: all 0.2s ease;

  &:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
`;
