
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

app.use(cors());
app.use(express.json());

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// Temporary login tokens (cleared when backend restarts)
const activeTokens = new Set();

app.get("/", (req, res) => {
  res.send("YouTube QR Manager Backend is Running!");
});

// Get latest YouTube video link
app.get("/api/video", async (req, res) => {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/video_settings?select=video_url&order=id.desc&limit=1`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`
        }
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const data = await response.json();

    if (!data.length) {
      return res.status(404).json({ message: "No video found" });
    }

    res.json({ videoLink: data[0].video_url });

  } catch (error) {
    console.error("Fetch error:", error.message);
    res.status(500).json({ message: "Unable to fetch video" });
  }
});

// Admin login
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (
    !ADMIN_USERNAME ||
    !ADMIN_PASSWORD ||
    username !== ADMIN_USERNAME ||
    password !== ADMIN_PASSWORD
  ) {
    return res.status(401).json({
      message: "Invalid username or password"
    });
  }

  const token = crypto.randomBytes(32).toString("hex");
  activeTokens.add(token);

  res.json({
    message: "Login successful",
    token
  });
});

// Check admin token
function verifyAdmin(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token || !activeTokens.has(token)) {
    return res.status(401).json({
      message: "Unauthorized. Please login again."
    });
  }

  next();
}

// Update YouTube video link
app.put("/api/admin/video", verifyAdmin, async (req, res) => {
  try {
    const { videoLink } = req.body;

    let parsedUrl;

    try {
      parsedUrl = new URL(videoLink);
    } catch {
      return res.status(400).json({
        message: "Please enter a valid YouTube URL"
      });
    }

    const validHosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
      "www.youtube-nocookie.com"
    ];

    if (
      !["https:"].includes(parsedUrl.protocol) ||
      !validHosts.includes(parsedUrl.hostname)
    ) {
      return res.status(400).json({
        message: "Only valid YouTube links are allowed"
      });
    }

    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/video_settings?id=eq.1`,
      {
        method: "PATCH",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=representation"
        },
        body: JSON.stringify({
          video_url: videoLink,
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }

    const updatedRows = await response.json();

    if (!updatedRows.length) {
      return res.status(404).json({
        message: "Video record with ID 1 was not found"
      });
    }

    res.json({
      message: "YouTube video updated successfully",
      videoLink: updatedRows[0].video_url
    });

  } catch (error) {
    console.error("Update error:", error.message);
    res.status(500).json({
      message: "Unable to update video"
    });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
