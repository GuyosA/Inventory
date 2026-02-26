"use client";

import { useState, useRef } from "react";
import { Upload, X, Image, Film } from "lucide-react";
import { cn } from "@/lib/utils";

export interface UploadedMedia {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
}

interface MediaUploaderProps {
  media: UploadedMedia[];
  onUpload: (file: UploadedMedia) => void;
  onRemove: (id: string) => void;
}

export function MediaUploader({ media, onUpload, onRemove }: MediaUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    setUploading(true);

    for (const file of Array.from(files)) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const data = await res.json();
          alert(data.error || "Upload failed");
          continue;
        }

        const data = await res.json();
        onUpload({
          id: data.filename,
          ...data,
        });
      } catch {
        alert("Upload failed");
      }
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">Media</label>

      {media.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {media.map((m) => (
            <div
              key={m.id}
              className="relative h-24 w-24 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden group"
            >
              {m.mimeType.startsWith("image") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt={m.originalName} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Film className="h-8 w-8 text-gray-400" />
                </div>
              )}
              <button
                type="button"
                onClick={() => onRemove(m.id)}
                className="absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-1 py-0.5">
                <p className="truncate text-[10px] text-white">{m.originalName}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        className={cn(
          "flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors",
          dragOver ? "border-brand-400 bg-brand-50" : "border-gray-300 hover:border-gray-400"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <div className="text-center">
          {uploading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <svg className="h-5 w-5 animate-spin text-brand-500" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Uploading...
            </div>
          ) : (
            <>
              <Upload className="mx-auto h-8 w-8 text-gray-400" />
              <p className="mt-2 text-sm text-gray-600">
                Drag & drop or <span className="font-medium text-brand-600">click to upload</span>
              </p>
              <p className="mt-1 text-xs text-gray-400">Images & videos up to 100MB</p>
            </>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="image/*,video/*"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
    </div>
  );
}
