export interface DigestTitleItem {
  title: string;
  source: string;
}

export interface DigestListItem {
  date: string;
  dateFormatted: string;
  dateShort: string;
  sentAt: string;
  isToday: boolean;
  articleCount: number;
  titles: DigestTitleItem[];
}

export interface ArticleDetail {
  pos: number;
  source: string;
  title: string;
  summary: string | null;
  originalDate: string;
  url: string;
}

export interface DigestDetail {
  date: string;
  dateFormatted: string;
  dateShort: string;
  sentAt: string;
  isToday: boolean;
  articles: ArticleDetail[];
}
