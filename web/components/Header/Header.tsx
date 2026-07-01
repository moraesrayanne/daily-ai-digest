'use client';

import Link from 'next/link';
import { useTheme } from '@/lib/ThemeProvider';
import {
  Wrapper,
  Inner,
  Left,
  BackBtn,
  LogoIcon,
  LogoText,
  StatusDot,
  StatusRow,
  StatusText,
  Right,
  ThemeButton,
} from './Header.styles';

interface HeaderProps {
  showBack?: boolean;
  lastUpdated?: string;
}

export function Header({ showBack, lastUpdated }: HeaderProps) {
  const { dark, toggle } = useTheme();

  return (
    <Wrapper>
      <Inner>
        <Left>
          {showBack && (
            <Link href="/" style={{ textDecoration: 'none' }}>
              <BackBtn>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M10 12L6 8L10 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Feed
              </BackBtn>
            </Link>
          )}
          <Link
            href="/"
            style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}
          >
            <LogoIcon>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M7 1L9 5.5H13.5L10 8.5L11.5 13L7 10.5L2.5 13L4 8.5L0.5 5.5H5L7 1Z"
                  fill="white"
                />
              </svg>
            </LogoIcon>
            <LogoText>
              Daily <em>AI</em> Digest
            </LogoText>
          </Link>
        </Left>

        <Right>
          <StatusRow>
            <StatusDot />
            <StatusText>Atualizado {lastUpdated ?? '--:--'}</StatusText>
          </StatusRow>

          <ThemeButton
            onClick={toggle}
            aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {dark ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 1.5V3M8 13v1.5M3.05 3.05L4.1 4.1M11.9 11.9l1.05 1.05M1.5 8H3M13 8h1.5M3.05 12.95L4.1 11.9M11.9 4.1l1.05-1.05"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M13.5 9.5A5.5 5.5 0 116.5 2.5a4.5 4.5 0 007 7z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </ThemeButton>
        </Right>
      </Inner>
    </Wrapper>
  );
}
