import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

export default function Create({ me }: { me?: { id: string } }) {
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [perImageCaptions, setPerImageCaptions] = useState<string[]>([]);
  const navigate = useNavigate();

  // preview URLs
  const previewUrls = useMemo(
    () => files.map((f) => URL.createObjectURL(f)),
    [files]
  );

  const prevPreviewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    prevPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    prevPreviewUrlsRef.current = previewUrls.slice();

    return () => {
      prevPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      prevPreviewUrlsRef.current = [];
    };
  }, [previewUrls]);

  // sync captions length with files length
  useEffect(() => {
    setPerImageCaptions((prev) => {
      const next = prev.slice(0, files.length);
      while (next.length < files.length) next.push("");
      return next;
    });
  }, [files]);

  function fileToDataUrl(f: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });
  }

  const share = useCallback(async () => {
    if (!files.length) return;

    try {
      const urls = await Promise.all(files.map(fileToDataUrl));

      const resp = await fetch("http://localhost:8080/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // authorId is optional for now
          authorId: me?.id || null,
          caption,
          imageUrls: urls,
          imageCaptions: perImageCaptions,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `Request failed (${resp.status})`);
      }

      // reset
      setCaption("");
      setPerImageCaptions([]);
      setFiles([]);
      prevPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      prevPreviewUrlsRef.current = [];

      navigate("/home");
    } catch (err) {
      console.error("Share failed:", err);
      alert("Failed to create post.");
    }
  }, [me, files, caption, perImageCaptions, navigate]);

  return (
    <div className="card p12">
      <h3 className="h3">Create new post</h3>

      <div className="row gap16 wrap">
        <div className="previewWrap">
          {previewUrls.length ? (
            previewUrls.map((url, i) => (
              <div key={url} style={{ marginBottom: 12 }}>
                <img src={url} alt={`preview ${i + 1}`} className="preview" />
                <input
                  className="field mt8"
                  placeholder={`Text over image ${i + 1}`}
                  value={perImageCaptions[i] ?? ""}
                  onChange={(e) => {
                    const next = perImageCaptions.slice();
                    next[i] = e.target.value;
                    setPerImageCaptions(next);
                  }}
                />
              </div>
            ))
          ) : (
            <div className="empty">Choose one or more images.</div>
          )}
        </div>

        <div style={{ minWidth: 260, flex: 1 }}>
          <textarea
            className="field"
            placeholder="Overall caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="mt12"
          />
        </div>
      </div>

      <div className="row end mt12">
        <button className="pill" onClick={share} disabled={!previewUrls.length}>
          Share
        </button>
      </div>
    </div>
  );
}
