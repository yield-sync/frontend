// server.js
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";


const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4173;
const backendURL = process.env.BACKEND_URL || "http://localhost:5000";

express().use(
	express.static(path.join(__dirname, "dist"))
).use(
	"/api",
	async (req, res) => 
	{
		const requestURL = `${backendURL}/api${req.url}`;

		console.log(requestURL);
		

		const response = await fetch(requestURL, {
			method: req.method,
			headers: req.headers,
			body: req.method !== "GET" && req.method !== "HEAD" ? req : undefined,
		});

		res.status(response.status);
		
		response.body.pipe(res);
	}
).get(
	"*",
	(req, res) =>
	{
		const filePath = path.join(__dirname, "dist", "index.html");

		res.sendFile(filePath);
	}
).listen(
	PORT,
	() => 
	{
		console.log(`Frontend server running on port ${PORT}`);
	}
);
