import { useState } from "react";
import api from "./api";
import "./App.css";

function App() {
  const [content, setContent] = useState("");
  const [ttl, setTtl] = useState("");
  const [views, setViews] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    setLink("");

    if (!content.trim()) {
      setError("Paste content cannot be empty");
      return;
    }

    try {
      const payload = {
        content: content
      };

      if (ttl) payload.ttl_seconds = Number(ttl);
      if (views) payload.max_views = Number(views);

      const res = await api.post("/pastes", payload);
      setLink(res.data.url);
      setContent("");
      setTtl("");
      setViews("");
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data.error);
      } else {
        setError("Server error. Try again later.");
      }
    }
  };

  return (
    <div className="page">
      <div className="container">
        <h1>Pastebin Lite</h1>

        <textarea
          placeholder="Enter your paste content here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        <input
          type="number"
          min="1"
          placeholder="TTL seconds (optional)"
          value={ttl}
          onChange={(e) => setTtl(e.target.value)}
        />

        <input
          type="number"
          min="1"
          placeholder="Max views (optional)"
          value={views}
          onChange={(e) => setViews(e.target.value)}
        />

        <button onClick={submit}>Create Paste</button>

        {error && <p className="error">{error}</p>}

        {link && (
          <div className="result">
            <p>Shareable URL:</p>
            <a href={link} target="_blank" rel="noreferrer">
              {link}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
