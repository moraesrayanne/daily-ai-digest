export const SOURCE_COLORS: Record<string, { bg: string; color: string }> = {
  arxiv: { bg: '#EEF0FF', color: '#4A55D0' },
  hn: { bg: '#FFF0E8', color: '#C04A00' },
  devto: { bg: '#E8F5E9', color: '#2A7A3A' },
  techcrunch: { bg: '#F3E8FF', color: '#7C3AAD' },
  mit: { bg: '#E8F4FF', color: '#0A5FA8' },
};

export const DEFAULT_SOURCE_COLOR = { bg: '#FFF0E8', color: '#C04A00' };

export const SOURCE_LABELS: Record<string, string> = {
  arxiv: 'arXiv',
  hn: 'Hacker News',
  devto: 'dev.to',
  techcrunch: 'TechCrunch',
  mit: 'MIT Tech Review',
};
