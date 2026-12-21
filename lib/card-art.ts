import { readFile } from "node:fs/promises";
import { join } from "node:path";

let crest: string | null | undefined;
/** The Stallion logo as a data URL, for picture cards made with next/og. */
export async function crestDataUrl(): Promise<string | null> {
  if (crest === undefined) {
    const png = await readFile(join(process.cwd(), "lib/assets/stallion-logo.png")).catch(() => null);
    crest = png ? `data:image/png;base64,${png.toString("base64")}` : null;
  }
  return crest;
}
