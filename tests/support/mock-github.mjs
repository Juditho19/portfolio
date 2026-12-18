/**
 * A stand-in for GitHub and the picture store: sign-in, one repository, uploads, and a way to say who signs in.
 * Used by the browser tests only. GET /__test/commits shows what was saved.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 3999);
const original = readFileSync(new URL("../../src/content/site.json", import.meta.url), "utf8");
const sha = (text) => createHash("sha1").update(text).digest("hex");

const stored = {};
let person, files, commits, pictures, trees, codes;
const reset = () => {
  person = "Juditho19";
  files = { "src/content/site.json": { text: original, sha: sha(original) } };
  commits = [{ sha: sha("first"), tree: sha("tree"), message: "first" }];
  pictures = [];
  trees = {};
  codes = {};
};
reset();

createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  const parts = [];
  for await (const part of request) parts.push(part);
  const bytes = Buffer.concat(parts);
  const raw = bytes.toString();
  const isJson = request.headers["content-type"]?.includes("json");
  const body = isJson && raw ? JSON.parse(raw) : {};
  const json = (data, status = 200) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(data));
  };
  const { pathname: path, searchParams: query } = url;

  if (path === "/__test/reset") return reset(), json({});
  if (path === "/__test/person") return (person = query.get("login")), json({});
  if (path === "/__test/commits") return json({ commits, files, pictures });
  if (path === "/__test/elsewhere") {
    const text = original.replace("Front-end developer", "Changed elsewhere");
    files["src/content/site.json"] = { text, sha: sha(text) };
    return json({});
  }

  // What was stored, for tests that show it on the page.
  if (path.startsWith("/stored/")) {
    const bytesOf = stored[path.slice(8)];
    response.writeHead(bytesOf ? 200 : 404, { "Access-Control-Allow-Origin": "*", "Content-Type": path.endsWith(".webp") ? "image/webp" : "application/octet-stream" });
    return response.end(bytesOf);
  }
  if (path.startsWith("/blob")) {
    stored[query.get("pathname")] = bytes;
    const name = query.get("pathname");
    pictures.push({ name, type: request.headers["x-content-type"], isWebp: bytes.subarray(8, 12).toString() === "WEBP" });
    const address = `https://tsvzwswfiizykycw.public.blob.vercel-storage.com/${name}`;
    return json({ url: address, downloadUrl: address, pathname: name, contentType: "image/webp", contentDisposition: "", etag: "x" });
  }

  if (path === "/login/oauth/authorize") {
    const code = sha(String(Math.random()));
    codes[code] = { person, challenge: query.get("code_challenge") };
    const back = new URL(query.get("redirect_uri"));
    back.searchParams.set("code", code);
    back.searchParams.set("state", query.get("state"));
    response.writeHead(302, { Location: back.href });
    return response.end();
  }
  if (path === "/login/oauth/access_token") {
    const found = codes[body.code];
    delete codes[body.code];
    const proof = createHash("sha256").update(body.code_verifier ?? "").digest("base64url");
    if (!found || proof !== found.challenge || body.client_secret !== "test-secret") return json({ error: "bad" });
    return json({ access_token: `token-${found.person}` });
  }

  const login = request.headers.authorization?.replace("Bearer token-", "");
  if (!login) return json({}, 401);
  if (path === "/user") return json({ login });

  const route = path.replace("/repos/Juditho19/portfolio/", "");
  if (route.startsWith("contents/")) {
    const file = files[decodeURIComponent(route.slice(9))];
    return file ? json({ content: Buffer.from(file.text).toString("base64"), sha: file.sha }) : json({}, 404);
  }
  if (route === "git/ref/heads/main") return json({ object: { sha: commits.at(-1).sha } });
  if (route === "git/trees") {
    const id = sha(raw);
    trees[id] = body.tree;
    return json({ sha: id }, 201);
  }
  if (route === "git/commits") {
    const commit = { sha: sha(raw), tree: body.tree, message: body.message, parents: body.parents };
    trees[commit.sha] = commit;
    return json(commit, 201);
  }
  if (route.startsWith("git/commits/")) return json({ tree: { sha: commits.at(-1).tree } });
  if (route === "git/refs/heads/main" && request.method === "PATCH") {
    if (body.force) return json({}, 403);
    const commit = trees[body.sha];
    if (commit.parents[0] !== commits.at(-1).sha) return json({}, 422);
    commits.push(commit);
    for (const { path: name, content } of trees[commit.tree]) {
      files[name] = { text: content, sha: sha(content) };
    }
    return json({});
  }
  return json({ path }, 404);
}).listen(PORT);
