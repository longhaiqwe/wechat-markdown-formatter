export type ImageRegistry = {
  entries: Record<string, string>;
  objectUrls: string[];
};

type FileWithRelativePath = File & {
  webkitRelativePath?: string;
};

function uniq(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

export function normalizeAssetPath(path: string): string {
  return decodeURIComponent(path.trim())
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')
    .replace(/\/{2,}/g, '/');
}

function trimRootSegment(path: string): string {
  const segments = path.split('/');

  if (segments.length <= 1) {
    return path;
  }

  return segments.slice(1).join('/');
}

function collectFileKeys(file: FileWithRelativePath): string[] {
  const keys = [normalizeAssetPath(file.name)];
  const relativePath = file.webkitRelativePath ? normalizeAssetPath(file.webkitRelativePath) : '';

  if (relativePath) {
    keys.push(relativePath);
    keys.push(trimRootSegment(relativePath));
  }

  return uniq(keys);
}

export function createImageRegistry(
  files: File[],
  createObjectUrl: (file: File) => string = (file) => URL.createObjectURL(file),
): ImageRegistry {
  const entries: Record<string, string> = {};
  const objectUrls: string[] = [];

  files.forEach((file) => {
    if (!file.type.startsWith('image/')) {
      return;
    }

    const objectUrl = createObjectUrl(file);
    objectUrls.push(objectUrl);

    collectFileKeys(file as FileWithRelativePath).forEach((key) => {
      if (!entries[key]) {
        entries[key] = objectUrl;
      }
    });
  });

  return { entries, objectUrls };
}

export function mergeImageRegistries(current: ImageRegistry, incoming: ImageRegistry): ImageRegistry {
  return {
    entries: {
      ...current.entries,
      ...incoming.entries,
    },
    objectUrls: [...current.objectUrls, ...incoming.objectUrls],
  };
}

export function resolveImageSource(src: string, registry: ImageRegistry): string | undefined {
  const normalized = normalizeAssetPath(src);

  if (registry.entries[normalized]) {
    return registry.entries[normalized];
  }

  const basename = normalized.split('/').pop();

  if (basename && registry.entries[basename]) {
    return registry.entries[basename];
  }

  return undefined;
}

export function revokeImageRegistry(registry: ImageRegistry): void {
  registry.objectUrls.forEach((url) => URL.revokeObjectURL(url));
}
