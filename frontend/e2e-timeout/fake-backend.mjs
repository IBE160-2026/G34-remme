// Fake backend for the time-budget suite (story 2.3, AD-14). Listens on 127.0.0.1:8000, where
// the production build's `/api/*` rewrite points, and picks its behaviour from a marker in the
// submitted CV text. Never calls Claude and never logs a request body.
//
//   SLOW45 -> valid `result` after 45 s     HANG -> never answers (the proxy gives up at 75 s)
//   E503   -> 503                           E422 -> 422
//   DROP   -> destroys the socket            no marker -> `no_requirements`

import { createServer } from "node:http";

const HOST = "127.0.0.1";
const PORT = 8000;
const SLOW_MS = 45_000;

const SLOW_SCORE = 67;

const RESULT = {
  match_score: SLOW_SCORE,
  potential_score: null,
  show_good_match: false,
  points_achieved: 2,
  points_max: 3,
  requirements: [
    {
      text: "Erfaring med Python",
      type: "must",
      status: "met",
      quote: "Python",
      hint: null,
      downgraded: false,
      rejected_quote: null,
      points: 2,
      points_max: 2,
    },
    {
      text: "Erfaring med skytjenester",
      type: "should",
      status: "missing",
      quote: null,
      hint: "Nevn eventuell erfaring med skytjenester.",
      downgraded: false,
      rejected_quote: null,
      points: 0,
      points_max: 1,
    },
  ],
  counts: {
    met: { must: 1, should: 0, total: 1 },
    partial: { must: 0, should: 0, total: 0 },
    missing: { must: 0, should: 1, total: 1 },
    downgraded: 0,
  },
};

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(text),
  });
  res.end(text);
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const path = (req.url ?? "").split("?")[0];
  if (req.method === "GET" && path === "/api/status") {
    sendJson(res, 200, { demo: false, max_chars: 15000 });
    return;
  }
  if (req.method !== "POST" || path !== "/api/analyze") {
    sendJson(res, 404, { detail: "Not Found" });
    return;
  }
  const body = await readJson(req);
  const cv = typeof body?.cv === "string" ? body.cv : "";
  if (cv.includes("SLOW45")) {
    setTimeout(() => sendJson(res, 200, { outcome: "result", result: RESULT }), SLOW_MS);
  } else if (cv.includes("HANG")) {
    // Never answers; the socket stays open until the proxy or the client gives up.
  } else if (cv.includes("E503")) {
    sendJson(res, 503, { detail: "Service Unavailable" });
  } else if (cv.includes("E422")) {
    sendJson(res, 422, { detail: [] });
  } else if (cv.includes("DROP")) {
    req.socket.destroy();
  } else {
    sendJson(res, 200, { outcome: "no_requirements" });
  }
});

// No server-side limit on receiving a request; the scenarios decide when to answer.
server.requestTimeout = 0;
server.keepAliveTimeout = 5_000;

server.listen(PORT, HOST, () => {
  console.error(`[e2e-timeout] Fake backend on http://${HOST}:${PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => process.exit(0));
}
