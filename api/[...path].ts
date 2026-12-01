import app from "../packages/web/src/api/index.js";

type VercelRequestLike = {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type VercelResponseLike = {
  statusCode: number;
  setHeader(name: string, value: string | string[]): void;
  end(body?: Buffer): void;
};

/** Forwards Vercel API requests to the existing Hono application. */
export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }

  const method = req.method ?? "GET";
  const body = method === "GET" || method === "HEAD" || req.body == null
    ? undefined
    : typeof req.body === "string"
      ? req.body
      : JSON.stringify(req.body);

  const request = new Request(new URL(req.url ?? "/", `https://${req.headers.host ?? "localhost"}`), {
    method,
    headers,
    body,
  });
  const response = await app.fetch(request);

  res.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name.toLowerCase() !== "set-cookie") res.setHeader(name, value);
  });
  const cookies = response.headers.getSetCookie?.();
  if (cookies?.length) res.setHeader("set-cookie", cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}
