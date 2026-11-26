import { NextResponse } from "next/server";

export class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function errorResponse(error: unknown) {
  if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: "The service could not complete this request." }, { status: 500 });
}

export function enforceSameOrigin(request: Request) {
  const requestUrl = new URL(request.url);
  const host = request.headers.get("host");
  const supplied = request.headers.get("origin");
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const trusted = [requestUrl.origin, host && `${requestUrl.protocol}//${host.toLowerCase()}`, configured && new URL(configured).origin];
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    supplied && !trusted.includes(supplied)) {
    throw new RequestError(403, "This request must come from LifeFix.");
  }
}

export async function boundedBody(request: Request, max: number) {
  const supplied = Number(request.headers.get("content-length"));
  if (supplied > max) throw new RequestError(413, "This request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError(400, "The request is empty.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      void reader.cancel();
      throw new RequestError(413, "This request is too large.");
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks, size), { headers: { "Content-Type": request.headers.get("content-type") ?? "" } });
}
