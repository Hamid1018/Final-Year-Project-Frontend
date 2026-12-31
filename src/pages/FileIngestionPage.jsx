import React, { useState } from "react";
import { uploadIngestionFile } from "../api/fileIngestionApi";

export default function FileIngestionPage() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setMessage({ text: "Pehle koi .csv, .xlsx, ya .json file select karein.", type: "error" });
      return;
    }

    setUploading(true);
    setMessage({ text: "", type: "" });

    try {
      const data = await uploadIngestionFile(file);
      setMessage({
        text: `Uploaded! Status: ${data.status} (ID: ${data.file_id})`,
        type: "success",
      });
      setFile(null);
    } catch (err) {
      setMessage({ text: err.message || "Server connection error.", type: "error" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">File Upload (Ingestion)</h1>

      <form
        onSubmit={handleUpload}
        className="bg-white shadow rounded-lg p-5 mb-6 flex flex-col sm:flex-row items-center gap-4 border"
      >
        <input
          type="file"
          accept=".csv,.xlsx,.json"
          onChange={(e) => setFile(e.target.files[0])}
          className="border p-2 rounded w-full sm:w-auto flex-1"
        />
        <button
          type="submit"
          disabled={uploading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded font-medium disabled:opacity-50"
        >
          {uploading ? "Uploading..." : "Upload File"}
        </button>
      </form>

      {message.text && (
        <div
          className={`p-3 rounded ${
            message.type === "success"
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}