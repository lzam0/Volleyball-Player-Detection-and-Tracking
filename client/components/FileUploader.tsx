"use client";

import React, { useCallback, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { X, UploadCloud, Film, CalendarDays, FileVideo } from "lucide-react";
import Image from "next/image";
import { toast, Toaster } from "sonner";

interface FileUploaderProps {
  className?: string;
}

const FileUploader = ({ className }: FileUploaderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [videoTitle, setVideoTitle] = useState("");
  const [footageDate, setFootageDate] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1GB

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    setFiles((prev) => [...prev, ...acceptedFiles]);
    setIsDragOver(false);
  }, []);

  const onDropRejected = useCallback((rejectedFiles: FileRejection[]) => {
    setIsDragOver(false);
    rejectedFiles.forEach(({ file, errors }) => {
      errors.forEach((e) => {
        if (e.code === "file-too-large")
          toast.error(`${file.name}: Exceeds 1GB limit`);
        if (e.code === "file-invalid-type")
          toast.error(`${file.name}: Not a supported video format`);
      });
    });
  }, []);

  const { getInputProps, getRootProps, open } = useDropzone({
    onDrop,
    onDropRejected,
    onDragEnter: () => setIsDragOver(true),
    onDragLeave: () => setIsDragOver(false),
    accept: {
      "video/*": [".mp4", ".mov", ".avi", ".mkv", ".webm", ".ogg"],
    },
    maxSize: MAX_FILE_SIZE,
    multiple: true,
    noClick: false,
  });

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClose = () => {
    setIsOpen(false);
    setFiles([]);
    setVideoTitle("");
    setFootageDate("");
  };

  const handleUpload = async () => {
    if (!files.length || isUploading) return;

    if (!videoTitle.trim()) {
      toast.error("Please enter a video title.");
      return;
    }
    if (!footageDate) {
      toast.error("Please select the date of the footage.");
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));
      formData.append("title", videoTitle.trim());
      formData.append("footage_date", footageDate);

      const res = await fetch("http://localhost:5000/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      console.log("Upload success:", data);

      toast.success(`Uploaded ${files.length} file(s) successfully`);
      handleClose();
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <Toaster position="bottom-right" richColors />

      {/* Trigger button */}
      <Button
        type="button"
        className={cn("uploader-button", className)}
        onClick={() => setIsOpen(true)}
      >
        <Image src="/assets/icons/upload.svg" alt="upload" width={20} height={20} />
        <span className="ml-2">Upload Video</span>
      </Button>

      {/* Modal backdrop */}
      {isOpen && (
        <div className="upload-modal-backdrop" onClick={handleClose}>
          {/* Modal panel — stop propagation so clicking inside doesn't close */}
          <div
            className="upload-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="upload-modal-header">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-brand" />
                <h2 className="h3 text-light-100">Upload Footage</h2>
              </div>
              <button onClick={handleClose} className="upload-modal-close" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="upload-modal-body">

              {/* Drag & Drop zone */}
              <div
                {...getRootProps()}
                className={cn(
                  "upload-dropzone",
                  isDragOver && "upload-dropzone-active"
                )}
              >
                <input {...getInputProps()} />
                <UploadCloud
                  className={cn(
                    "w-10 h-10 mb-3 transition-colors",
                    isDragOver ? "text-brand" : "text-light-300"
                  )}
                />
                <p className="subtitle-2 text-light-100 text-center">
                  Drag & drop video files here
                </p>
                <p className="caption text-light-200 mt-1 text-center">
                  MP4, MOV, AVI, MKV, WEBM — up to 1 GB each
                </p>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); open(); }}
                  className="upload-browse-btn mt-4"
                >
                  Browse Files
                </button>
              </div>

              {/* Selected files list */}
              {files.length > 0 && (
                <div className="upload-file-list">
                  <p className="caption text-light-200 mb-2">
                    Selected ({files.length})
                  </p>
                  <ul className="space-y-2">
                    {files.map((file, index) => (
                      <li key={index} className="upload-file-item">
                        <FileVideo className="w-4 h-4 text-brand shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="preview-item-name truncate">{file.name}</p>
                          <p className="caption text-light-200">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveFile(index)}
                          className="upload-remove-btn"
                          aria-label="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Video Title */}
              <div className="upload-field">
                <label className="upload-label" htmlFor="videoTitle">
                  <Film className="w-4 h-4" />
                  Video Title
                </label>
                <input
                  id="videoTitle"
                  type="text"
                  className="upload-input"
                  placeholder="e.g. Match Day"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                />
              </div>

              {/* Date of footage */}
              <div className="upload-field">
                <label className="upload-label" htmlFor="footageDate">
                  <CalendarDays className="w-4 h-4" />
                  Date of Footage
                </label>
                <input
                  id="footageDate"
                  type="date"
                  className="upload-input"
                  value={footageDate}
                  onChange={(e) => setFootageDate(e.target.value)}
                />
              </div>
            </div>

            {/* Footer */}
            <div className="upload-modal-footer">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="upload-cancel-btn"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleUpload}
                disabled={!files.length || isUploading}
                className="form-submit-button"
              >
                {isUploading
                  ? "Uploading..."
                  : `Confirm Upload${files.length ? ` (${files.length})` : ""}`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FileUploader;
