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

const ORIGINAL_PATH_PARAM = "__hono_path";

/** Vercel's Node function entry point; restores the API path passed by vercel.json. */
export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }

  const hostHeader = req.headers.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  const url = new URL(req.url ?? "/", `https://${host ?? "localhost"}`);
  const originalPath = url.searchParams.get(ORIGINAL_PATH_PARAM);
  if (originalPath) {
    if (originalPath !== "/api" && !originalPath.startsWith("/api/")) {
      res.statusCode = 404;
      res.end(Buffer.from("Not Found"));
      return;
    }
    url.pathname = originalPath;
    url.searchParams.delete(ORIGINAL_PATH_PARAM);
  }

  const method = req.method ?? "GET";
  const body = method === "GET" || method === "HEAD" || req.body == null
    ? undefined
    : typeof req.body === "string"
      ? req.body
      : JSON.stringify(req.body);
  const request = new Request(url, { method, headers, body });
  const response = await app.fetch(request);

  res.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name.toLowerCase() !== "set-cookie") res.setHeader(name, value);
  });
  const cookies = response.headers.getSetCookie?.();
  if (cookies?.length) res.setHeader("set-cookie", cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}
