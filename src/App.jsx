
import { useState, useEffect } from "react";
import { QRCodeCanvas } from "qrcode.react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [newVideoLink, setNewVideoLink] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [page, setPage] = useState("home");

  const permanentLink = window.location.origin + "/watch";

  // Download QR Code
  const downloadQR = () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;

    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = "youtube-dynamic-qr.png";
    link.click();
  };

  // Watch page redirect
  useEffect(() => {
    if (window.location.pathname === "/watch") {
      const openLatestVideo = async () => {
        try {
          const response = await fetch(`${API_URL}/video`);

          if (!response.ok) {
            throw new Error("Unable to fetch video");
          }

          const data = await response.json();

          if (data.videoLink) {
            window.location.replace(data.videoLink);
          } else {
            document.body.innerText = "No video link available.";
          }
        } catch (err) {
          console.error(err);
          document.body.innerText =
            "Unable to open video. Please try again later.";
        }
      };

      openLatestVideo();
    }
  }, []);

  // Admin Login
  const handleLogin = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      setToken(data.token);
      setPage("dashboard");
      setPassword("");
      setMessage("Login successful!");

    } catch (err) {
      setError(err.message);
    }
  };

  // Update YouTube Video
  const handleUpdate = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/admin/video`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          videoLink: newVideoLink
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Update failed");
      }

      setMessage("YouTube video updated successfully!");
      setNewVideoLink("");

    } catch (err) {
      setError(err.message);
    }
  };

  // Logout
  const handleLogout = () => {
    setToken("");
    setUsername("");
    setPassword("");
    setPage("home");
    setMessage("");
    setError("");
  };

  // Watch page
  if (window.location.pathname === "/watch") {
    return (
      <div className="app">
        <main className="main">
          <h2>Opening latest YouTube video...</h2>
          <p>Please wait.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app">

      <header className="header">
        <h2>▶ YouTube QR Manager</h2>

        {page === "dashboard" ? (
          <button className="login-btn" onClick={handleLogout}>
            Logout
          </button>
        ) : (
          <button
            className="login-btn"
            onClick={() => {
              setPage("login");
              setMessage("");
              setError("");
            }}
          >
            Admin Login
          </button>
        )}
      </header>

      {/* HOME PAGE */}
      {page === "home" && (
        <main className="main">
          <h1>Your Permanent YouTube QR Code</h1>

          <p>
            Scan this QR code to watch the latest YouTube video.
          </p>

          <div className="qr-card">
            <QRCodeCanvas
              value={permanentLink}
              size={220}
              level="H"
            />

            <h3>Scan & Watch</h3>

            <p>One QR Code. Unlimited Video Updates.</p>

            <button
              className="download-btn"
              onClick={downloadQR}
            >
              Download QR Code
            </button>
          </div>
        </main>
      )}

      {/* ADMIN LOGIN PAGE */}
      {page === "login" && (
        <main className="main">
          <div className="admin-card">
            <h2>Admin Login</h2>

            <form onSubmit={handleLogin}>
              <input
                type="text"
                placeholder="Enter Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Enter Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button className="primary-btn" type="submit">
                Login
              </button>
            </form>

            <button
              className="secondary-btn"
              onClick={() => setPage("home")}
            >
              Back to Home
            </button>

            {error && <p className="error-message">{error}</p>}
            {message && <p className="message">{message}</p>}
          </div>
        </main>
      )}

      {/* ADMIN DASHBOARD */}
      {page === "dashboard" && (
        <main className="main">
          <h1>Admin Dashboard</h1>
          <p>Manage your YouTube video link here.</p>

          <div className="admin-card">
            <h2>Update YouTube Video</h2>

            <form onSubmit={handleUpdate}>
              <input
                type="url"
                placeholder="Paste YouTube Video URL"
                value={newVideoLink}
                onChange={(e) => setNewVideoLink(e.target.value)}
                required
              />

              <button className="primary-btn" type="submit">
                Update Video
              </button>
            </form>

            {message && <p className="message">{message}</p>}
            {error && <p className="error-message">{error}</p>}
          </div>
        </main>
      )}

      <footer>
        © 2026 YouTube QR Manager
      </footer>

    </div>
  );
}

export default App;
