import type { StoryEntry } from '../types/site';
import { getStoryMedia } from './storyMedia';

export type StoryAction = 'draft' | 'publish' | 'unpublish';

export async function readServerStories(key?: string): Promise<StoryEntry[]> {
  const result = await fetch(key ? '/api/stories?drafts=1' : '/api/stories', {
    ...(key ? { headers: { Authorization: `Bearer ${key}` } } : {}),
    cache: 'no-store',
  });
  const body = await readResponse(result);
  if (!Array.isArray(body.stories)) throw new Error('The story server returned an invalid list.');
  return body.stories;
}

export async function writeServerStory(story: StoryEntry, action: StoryAction, key: string): Promise<StoryEntry> {
  let upload: { mime: string; bytes: string } | undefined;
  if (action === 'publish' && story.media?.source.kind === 'file') {
    const file = await getStoryMedia(story.media.source.key);
    if (!file) throw new Error('Reattach this story’s media on this device before publishing.');
    if (file.size > 3_000_000) throw new Error('Use an HTTPS media URL or upload a file up to 3 MB.');
    const data = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (let i = 0; i < data.length; i += 8192) binary += String.fromCharCode(...data.subarray(i, i + 8192));
    upload = { mime: file.type, bytes: btoa(binary) };
  }
  const result = await fetch('/api/stories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ action, story, upload }),
  });
  return (await readResponse(result)).story;
}

/** Turn a published daily note into a full Field Notes story (photos included). */
export async function promoteDailyNoteToStory(
  noteId: string,
  story: StoryEntry,
  key: string,
  removeNote = true,
): Promise<{ story: StoryEntry; noteRemoved: boolean }> {
  const result = await fetch('/api/stories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ action: 'promote-note', noteId, story, removeNote }),
  });
  return (await readResponse(result)) as { story: StoryEntry; noteRemoved: boolean };
}

async function readResponse(result: Response) {
  const body = result.headers.get('content-type')?.includes('application/json') ? await result.json() : null;
  if (!result.ok || !body) throw new Error(body?.error ?? 'The story server is unavailable.');
  return body;
}
