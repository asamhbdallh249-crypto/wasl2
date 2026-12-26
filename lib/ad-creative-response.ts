const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
]);

export function adCreativeResponse(mediaData: string, mimeType: string) {
  const separator = mediaData.indexOf(",");
  const encoded = separator >= 0 ? mediaData.slice(separator + 1) : "";
  if (
    !ALLOWED_MIME_TYPES.has(mimeType) ||
    !mediaData.startsWith(`data:${mimeType};base64,`) ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)
  ) {
    return new Response("Invalid creative", { status: 500 });
  }
  const bytes = Buffer.from(encoded, "base64");
  return new Response(bytes, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Length": String(bytes.length),
      "Content-Type": mimeType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
