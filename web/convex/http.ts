import { httpRouter } from "convex/server";
import { api, internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

// GET /latest -> {"id": "...", "createdAt": 1234} (tiny), or 204 if nothing posted.
// Supports If-None-Match, so a device polling with the last ETag gets an empty 304
// until a new image is posted.
http.route({
  path: "/latest",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const latest = await ctx.runQuery(api.posts.latest, {});
    if (!latest) return new Response(null, { status: 204, headers: { "Cache-Control": "no-cache" } });
    const etag = `"${latest.id}"`;
    const headers = { ETag: etag, "Cache-Control": "no-cache" };
    if (request.headers.get("If-None-Match") === etag) {
      return new Response(null, { status: 304, headers });
    }
    return new Response(JSON.stringify(latest), {
      status: 200,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }),
});

// GET /image?id=<post id> -> the PNG for that post. Posts never change, so it is cacheable forever.
http.route({
  path: "/image",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const storageId = await ctx.runQuery(internal.posts.storageIdFor, { id });
    const blob = storageId && (await ctx.storage.get(storageId));
    if (!blob) return new Response("Not found", { status: 404 });
    return new Response(blob, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }),
});

export default http;
