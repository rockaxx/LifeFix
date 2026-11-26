import { RequestError } from "./http";

const maxPages = 6;
const maxScanPages = 2;
const maxCharacters = 7200;

export async function readPdf(file: File) {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({
    data: new Uint8Array(await file.arrayBuffer()),
    enableXfa: false,
    isEvalSupported: false,
    maxImageSize: 16_000_000,
    verbosity: 0,
  });
  try {
    const document = await parser.getText({ first: maxPages });
    const scans = document.pages.filter((page) => page.text.trim().length < 18);
    const scanPages = scans.slice(0, maxScanPages).map((page) => page.num);
    const text = document.pages.filter((page) => !scans.includes(page))
      .map((page) => `Page ${page.num}:\n${page.text.trim()}`).join("\n\n");
    const images: string[] = [];
    if (scanPages.length > 0) {
      const info = await parser.getInfo({ parsePageInfo: true, partial: scanPages });
      for (const page of info.pages) {
        const width = Math.min(960, Math.floor(1400 * page.width / page.height));
        if (!Number.isFinite(width) || width < 1) throw new RequestError(422, "This PDF contains a page with unsupported dimensions.");
        const screenshot = await parser.getScreenshot({ partial: [page.pageNumber], desiredWidth: width, imageDataUrl: false });
        images.push(...screenshot.pages.map((item) => Buffer.from(item.data).toString("base64")));
      }
    }
    if (!text && !images.length) throw new RequestError(422, "This PDF has no readable pages.");
    return {
      text: text.slice(0, maxCharacters),
      images,
      scanPages,
      partial: document.total > maxPages || scans.length > maxScanPages || text.length > maxCharacters,
    };
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(422, "This PDF could not be read. Try an unlocked PDF or upload the pages as images.");
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}
