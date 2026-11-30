export function normalizeImageSource(value?: string | null) {
  const source = value?.trim().replace(/^\/?public\//, "/");
  if (!source || /[\\\u0000-\u001f\u007f]/.test(source)) return undefined;
  if (source.startsWith("/") && !source.startsWith("//")) return source;
  try {
    const url = new URL(source);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    return undefined;
  }
}

export function canOptimizeImage(source: string) {
  const url = new URL(source, "https://example.invalid");
  if (source.startsWith("/")) return url.pathname.startsWith("/images/") && !url.search && !/\.svg$/i.test(url.pathname);
  return url.protocol === "https:" && url.host === "res.cloudinary.com" &&
    /^\/[^/]+\/image\/upload\//.test(url.pathname) && !url.search && !/\.svg$/i.test(url.pathname);
}
