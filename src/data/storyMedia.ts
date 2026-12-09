import type { StoryMedia } from '../types/site';

export const STORY_MEDIA_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
} as const;

export function describeStoryFile(file: File): StoryMedia {
  if (!Object.hasOwn(STORY_MEDIA_TYPES, file.type)) {
    throw new Error('Choose a JPG, PNG, WebP, GIF, AVIF, MP4, or WebM file.');
  }
  if (!file.size || file.size > 50 * 1024 * 1024) {
    throw new Error('Choose a file between 1 byte and 50 MB.');
  }
  const extension = STORY_MEDIA_TYPES[file.type as keyof typeof STORY_MEDIA_TYPES];
  return {
    kind: file.type.startsWith('video/') ? 'video' : 'image',
    alt: '',
    source: { kind: 'file', key: `${crypto.randomUUID()}.${extension}`, name: file.name },
  };
}

async function accessMedia<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('merqato-story-media', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('media');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('media', mode);
      const operation = request(transaction.objectStore('media'));
      transaction.oncomplete = () => resolve(operation.result);
      transaction.onabort = () => reject(transaction.error ?? Error('Could not access story media.'));
      transaction.onerror = () => reject(transaction.error ?? Error('Could not access story media.'));
    });
  } finally {
    db.close();
  }
}

export const saveStoryMedia = (key: string, file: File) =>
  accessMedia('readwrite', store => store.put(file, key));

export const getStoryMedia = (key: string): Promise<Blob | undefined> =>
  accessMedia('readonly', store => store.get(key));
