const express = require("express");
const cors = require("cors");
const app = express();
const fs = require("fs");
const path = require("path");
const { getLatestRtLmp } = require("./spp/rt-lmp");
const { getDaRt, warmLatestDay } = require("./spp/da-rt");

const allowedOrigins = [
  "http://localhost:4200",
  "https://energy-dashboard-nzok.onrender.com",
  "https://energy-dashboard-hgq1ajzuu-ucaclouds-projects.vercel.app",
  "https://energy-dashboard-lemon.vercel.app",
  "https://energy-dashboard-r9eo0put7-ucaclouds-projects.vercel.app",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      let isVercelDomain = false;
      try {
        isVercelDomain = /\.vercel\.app$/.test(new URL(origin).hostname);
      } catch {
        return callback(new Error("Invalid origin"));
      }

      if (allowedOrigins.includes(origin) || isVercelDomain) {
        return callback(null, true);
      } else {
        console.warn(`CORS blocked: ${origin}`);
        return callback(new Error("Not allowed by CORS"));
      }
    },
  })
);

app.use(express.json());

const PORT = process.env.PORT || 3001;

app.get("/", (req, res) => {
  res.send("Energy Dashboard Backend is running");
});

app.get("/api/settlements", (req, res) => {
  res.json([
    { id: 1, name: "Market A", amount: 1234.56 },
    { id: 2, name: "Market B", amount: 7890.12 },
  ]);
});

app.get("/api/prices", (req, res) => {
  const prices = [
    {
      id: 1,
      node: "LZ_SOUTH",
      price: 28.45,
      timestamp: "2025-05-05T10:00:00Z",
    },
    { id: 2, node: "LZ_NORTH", price: 30.1, timestamp: "2025-05-05T10:00:00Z" },
  ];
  res.json(prices);
});

app.get("/api/lmp", (req, res) => {
  const filePath = path.join(__dirname, "data", "lmp-data.json");
  fs.readFile(filePath, "utf8", (err, data) => {
    if (err) {
      console.error("Error reading LMP data:", err);
      return res.status(500).json({ error: "Failed to load LMP data" });
    }
    res.json(JSON.parse(data));
  });
});

app.get("/api/lmp-comparison", (req, res) => {
  const filePath = path.join(__dirname, "data", "lmp-comparison.json");
  fs.readFile(filePath, "utf8", (err, data) => {
    if (err) {
      console.error("Error reading LMP Comparison data:", err);
      return res
        .status(500)
        .json({ error: "Failed to load LMP comparison data" });
    }
    res.json(JSON.parse(data));
  });
});

// Latest SPP real-time LMPs by settlement location (live, cached 5 min, sample fallback)
app.get("/api/lmp/latest", async (req, res) => {
  try {
    const payload = await getLatestRtLmp();
    res.set("Cache-Control", "public, max-age=60");
    res.json(payload);
  } catch (err) {
    console.error("Failed to load latest LMPs:", err);
    res.status(500).json({ error: "Failed to load latest LMPs" });
  }
});

// Day-Ahead vs Real-Time hourly LMPs for one operating day and settlement location.
// With partial=1, replies with Day-Ahead only (rtPending: true) while Real-Time is loading.
app.get("/api/lmp/da-rt", async (req, res) => {
  try {
    const date = typeof req.query.date === "string" ? req.query.date : undefined;
    const location = typeof req.query.location === "string" ? req.query.location : undefined;
    res.json(await getDaRt(date, location, { partial: req.query.partial === "1" }));
  } catch (err) {
    console.error("Failed to load DA/RT comparison:", err);
    res.status(500).json({ error: "Failed to load DA/RT comparison" });
  }
});

// Sample participant settlement statement (fictional, clearly labeled as sample)
app.get("/api/settlements/statement", (req, res) => {
  const filePath = path.join(__dirname, "data", "sample-statement.json");
  fs.readFile(filePath, "utf8", (err, data) => {
    if (err) {
      console.error("Error reading sample statement:", err);
      return res.status(500).json({ error: "Failed to load statement" });
    }
    res.json(JSON.parse(data));
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  warmLatestDay();
});
