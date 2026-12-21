import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { get, put } from "@vercel/blob";

/**
 * Run screenshots (runner area). Live: Vercel Blob, private (BLOB_READ_WRITE_TOKEN,
 * set when a Blob store is connected in Vercel). A test machine without it: a
 * temp folder. Only the team can open them, through /admin/results/file.
 */
const blobOn = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
const DIR = join(tmpdir(), "stallion-uploads");
export const uploadsAvailable = () => blobOn() || process.env.VERCEL !== "1";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const allowedImage = (type: string) => type in EXT;

/** Saves an image and returns where it is kept, e.g. "blob:results/abc.jpg" or "local:abc.jpg". */
export async function saveUpload(bytes: Uint8Array, contentType: string): Promise<string> {
  const name = `${Date.now().toString(36)}-${randomBytes(9).toString("base64url")}.${EXT[contentType] ?? "bin"}`;
  if (blobOn()) {
    const r = await put(`results/${name}`, Buffer.from(bytes), { access: "private", contentType, addRandomSuffix: false });
    return `blob:${r.pathname}`;
  }
  await mkdir(DIR, { recursive: true });
  await writeFile(join(DIR, name), bytes);
  return `local:${name}`;
}

/** Opens a saved image for the team. */
export async function readUpload(ref: string): Promise<{ body: BodyInit; contentType: string } | null> {
  if (ref.startsWith("blob:") && blobOn()) {
    const r = await get(ref.slice(5), { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return { body: r.stream, contentType: r.blob.contentType };
  }
  if (ref.startsWith("local:")) {
    const name = ref.slice(6);
    if (!/^[\w.-]+$/.test(name)) return null;
    const bytes = await readFile(join(DIR, name)).catch(() => null);
    if (!bytes) return null;
    const ext = name.split(".").pop() ?? "";
    return { body: new Uint8Array(bytes), contentType: Object.entries(EXT).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream" };
  }
  return null;
}
