const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");
const routes = require("./routes");

const app = express();
app.use(bodyParser.json());
// Enable CORS for all origins in development
app.use(cors({
    origin: true,
    credentials: true
}));

// Serve static frontend files
app.use(express.static(path.join(__dirname, "../frontend")));

// Serve index.html for root route
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

// Test endpoint
app.get("/test", (req, res) => {
    res.json({ message: "Server is working! All data is fetched live from Groq API." });
});

// Use API routes
app.use("/api", routes);

app.listen(5000, () => console.log("Server running on http://localhost:5000 — 100% Groq-powered"));
