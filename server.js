import express from "express";
import path from "path";
import { fileURLToPath } from "url";


const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4173;
const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");

/** Hop-by-hop and host-specific headers that must not be forwarded to the backend */
const SKIP_REQUEST_HEADERS = new Set(["host", "connection", "content-length", "transfer-encoding", "keep-alive"]);
const SKIP_RESPONSE_HEADERS = new Set(["connection", "content-encoding", "content-length", "transfer-encoding"]);


async function proxyApi(req, res)
{
	// originalUrl keeps the full path (/api, /api/user/login?...) exactly as the browser sent it
	const requestURL = `${BACKEND_URL}${req.originalUrl}`;
	const headers = {};

	for (const [key, value] of Object.entries(req.headers))
	{
		if (!SKIP_REQUEST_HEADERS.has(key))
		{
			headers[key] = value;
		}
	}

	const hasBody = req.method !== "GET" && req.method !== "HEAD" && req.body && req.body.length > 0;

	try
	{
		const response = await fetch(
			requestURL,
			{
				method: req.method,
				headers,
				body: hasBody ? req.body : undefined,
			}
		);

		res.status(response.status);

		response.headers.forEach((value, key) =>
		{
			if (!SKIP_RESPONSE_HEADERS.has(key))
			{
				res.setHeader(key, value);
			}
		});

		res.send(Buffer.from(await response.arrayBuffer()));
	}
	catch (error)
	{
		console.error(`Proxy to ${requestURL} failed: ${error.cause?.code || error.message}`);

		res.status(502).json({ error: "Could not reach the API server." });
	}
}


express().use(
	express.static(path.join(__dirname, "dist"))
).use(
	"/api",
	express.raw({ type: () => true, limit: "1mb" }),
	proxyApi,
).get(
	"*",
	(req, res) =>
	{
		res.sendFile(path.join(__dirname, "dist", "index.html"));
	}
).listen(
	PORT,
	() =>
	{
		console.log(`Frontend server running on port ${PORT}, proxying /api to ${BACKEND_URL}`);
	}
);
