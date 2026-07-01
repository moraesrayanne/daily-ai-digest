import { getDigests } from '@/lib/repositories/digestRepository';
import { DigestFeedClient } from './DigestFeedClient';

export async function DigestFeed() {
  const digests = await getDigests();

  return <DigestFeedClient digests={digests} />;
}
