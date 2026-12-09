import type { StoryEntry } from '../types/site';
import { getStoryMedia } from './storyMedia';

export async function exportStoryRelease(stories: StoryEntry[]) {
  const { Zip, ZipPassThrough, strToU8 } = await import('fflate');
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let zipError: Error | null = null;
  const zip = new Zip((error, data) => {
    if (error) zipError = error;
    else if (data.length) chunks.push(new Uint8Array(data));
  });

  const published: StoryEntry[] = [];
  for (const story of stories) {
    if (story.visible === false) continue;
    if (!story.title.trim() || !story.summary.trim() || !story.paragraphs.some(p => p.trim())) {
      throw new Error(`Complete the title, summary, and body of “${story.title || story.issueNumber}” before publishing.`);
    }
    const source = story.media?.source;
    if (source?.kind !== 'file') {
      published.push(story);
      continue;
    }

    if (!/^[a-f0-9-]+\.[a-z0-9]+$/i.test(source.key)) throw new Error('Invalid uploaded media key.');
    const blob = await getStoryMedia(source.key);
    if (!blob) throw new Error(`Reattach the media for “${story.title}” before exporting.`);
    const path = `story-media/${source.key}`;
    const entry = new ZipPassThrough(`public/${path}`);
    zip.add(entry);
    const reader = blob.stream().getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      entry.push(value);
    }
    entry.push(new Uint8Array(), true);
    published.push({ ...story, media: { ...story.media!, source: { kind: 'url', url: `/${path}` } } });
  }

  const data = new ZipPassThrough('src/data/publishedStories.json');
  zip.add(data);
  data.push(strToU8(JSON.stringify(published, null, 2) + '\n'), true);
  zip.end();
  if (zipError) throw zipError;

  const url = URL.createObjectURL(new Blob(chunks, { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'merqato-story-release.zip';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
