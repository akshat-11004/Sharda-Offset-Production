export async function readRequestJson(request: Request, maxBytes = 64 * 1024): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let received = 0;
  let json = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return JSON.parse(json + decoder.decode());
      received += value.byteLength;
      if (received > maxBytes) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
