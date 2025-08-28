import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function CreateStoryPage({
  me,
  onAddStory,
}: {
  me: { id: string; username: string; name?: string };
  onAddStory: (arg: {
    imageUrl: string;
  }) => Promise<string | null> | string | null;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [durationMs, setDurationMs] = useState(5000);
  const navigate = useNavigate();

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
  };

  function fileToDataUrl(f: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    // Convert the chosen file into a data URL
    const dataUrl = await fileToDataUrl(file);

    // Call onAddStory with { imageUrl }
    const id = await onAddStory({ imageUrl: dataUrl });

    if (id) {
      navigate(`/stories/${id}`);
    }
  };

  return (
    <div className="page">
      <h2>Create Story</h2>
      <form onSubmit={onSubmit} className="card" style={{ padding: 16 }}>
        <input
          type="file"
          accept="image/*,video/*"
          onChange={onPick}
          aria-label="Choose image or video"
        />

        {preview && (
          <div style={{ marginTop: 12 }}>
            {file?.type.startsWith("video") ? (
              <video
                src={preview}
                controls
                style={{ maxWidth: "100%", borderRadius: 12 }}
              />
            ) : (
              <img
                src={preview}
                alt="preview"
                style={{ maxWidth: "100%", borderRadius: 12 }}
              />
            )}
          </div>
        )}

        <label
          className="muted tiny"
          style={{ display: "block", marginTop: 12 }}
        >
          Optional text (not stored in backend yet)
        </label>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Say something…"
          className="textInput"
        />

        <label
          className="muted tiny"
          style={{ display: "block", marginTop: 12 }}
        >
          Duration (ms) for images (video uses its own length)
        </label>
        <input
          type="number"
          min={1000}
          step={500}
          value={durationMs}
          onChange={(e) =>
            setDurationMs(parseInt(e.target.value || "5000", 10))
          }
          className="textInput"
        />

        <div style={{ marginTop: 12 }}>
          <button className="pill">Post Story</button>
        </div>
      </form>
    </div>
  );
}
