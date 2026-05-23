import { vi, type MockedFunction } from 'vitest';
import { aggregate } from './aggregator';
import * as devto from '../adapters/devto';
import * as hackernews from '../adapters/hackernews';
import * as rss from '../adapters/rss';
import * as anthropic from '../adapters/anthropic';
import { Article } from '../types';

vi.mock('../adapters/devto');
vi.mock('../adapters/hackernews');
vi.mock('../adapters/rss');
vi.mock('../adapters/anthropic');

const makeArticle = (id: string): Article => ({
  id,
  title: `Article ${id}`,
  url: `https://example.com/${id}`,
  source: 'Test',
  publishedAt: new Date(),
  views: 0,
  comments: 0,
});

describe('aggregator', () => {
  afterEach(() => vi.clearAllMocks());

  it('runs all enabled adapters in parallel and merges results', async () => {
    (devto.fetchArticles as MockedFunction<typeof devto.fetchArticles>).mockResolvedValue([
      makeArticle('d1'),
    ]);
    (hackernews.fetchArticles as MockedFunction<typeof hackernews.fetchArticles>).mockResolvedValue(
      [makeArticle('h1')]
    );
    (rss.fetchArticles as MockedFunction<typeof rss.fetchArticles>).mockResolvedValue([
      makeArticle('r1'),
    ]);
    (anthropic.fetchArticles as MockedFunction<typeof anthropic.fetchArticles>).mockResolvedValue([
      makeArticle('n1'),
    ]);

    const articles = await aggregate();
    expect(articles).toHaveLength(4);
    expect(articles.map((a) => a.id)).toEqual(expect.arrayContaining(['d1', 'h1', 'r1', 'n1']));
  });

  it('returns flat array (no nested arrays)', async () => {
    (devto.fetchArticles as MockedFunction<typeof devto.fetchArticles>).mockResolvedValue([
      makeArticle('d1'),
      makeArticle('d2'),
    ]);
    (hackernews.fetchArticles as MockedFunction<typeof hackernews.fetchArticles>).mockResolvedValue(
      []
    );
    (rss.fetchArticles as MockedFunction<typeof rss.fetchArticles>).mockResolvedValue([
      makeArticle('r1'),
    ]);
    (anthropic.fetchArticles as MockedFunction<typeof anthropic.fetchArticles>).mockResolvedValue(
      []
    );

    const articles = await aggregate();
    expect(Array.isArray(articles)).toBe(true);
    articles.forEach((a) => expect(typeof a).toBe('object'));
    expect(articles).toHaveLength(3);
  });
});
