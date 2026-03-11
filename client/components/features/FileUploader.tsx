"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { X, UploadCloud, Film, CalendarDays, FileVideo } from "lucide-react";
import { toast } from "sonner";

interface FileUploaderProps {
  className?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({
  className,
  isOpen: isOpenProp,
  onClose,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [videoTitle, setVideoTitle] = useState("");
  const [footageDate, setFootageDate] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Use external isOpen if provided, otherwise fall back to internal state
  const isOpen = isOpenProp !== undefined ? isOpenProp : internalOpen;

  const MAX_FILE_SIZE = 1024 * 1024 * 1024 * 2; // 2GB

  // Detect mobile screen
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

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
          toast.error(`${file.name}: Exceeds 2GB limit`);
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
    noClick: true,
  });

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClose = () => {
    setInternalOpen(false);
    onClose?.(); // notify parent (MobileNavigation) if controlled externally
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

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      console.log("Upload success:", data);

      toast.success(`Uploaded ${files.length} file(s) successfully`);
      handleClose();

      // Refresh the page to show new files in gallery
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      {/* Trigger button — only rendered when used standalone (desktop) */}
      {isOpenProp === undefined && (
        <Button
          type="button"
          className={cn("uploader-button", className)}
          onClick={() => setInternalOpen(true)}
        >
          <UploadCloud className="w-5 h-5" />
          <span className="ml-2">Upload Video</span>
        </Button>
      )}

      {/* Modal — controlled by internal state (desktop) or parent props (mobile) */}
      {isOpen && (
        <div className="upload-modal-backdrop" onClick={handleClose}>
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
              <button onClick={handleClose} className="upload-modal-close">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="upload-modal-body">
              {/* Dropzone */}
              <div
                {...getRootProps()}
                className={cn(
                  "upload-dropzone",
                  isDragOver && "upload-dropzone-active",
                  isMobile && "upload-dropzone-mobile"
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
                  {isMobile
                    ? "Tap to select video files"
                    : "Drag & drop video files here"}
                </p>
                <p className="caption text-light-200 mt-1 text-center">
                  MP4, MOV, AVI, MKV, WEBM — up to 1 GB each
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    open();
                  }}
                  className="upload-browse-btn mt-4 py-3 px-4 text-base"
                >
                  Browse Files
                </button>
              </div>

              {/* Selected files */}
              {files.length > 0 && (
                <div className="upload-file-list mt-4">
                  <p className="caption text-light-200 mb-2">
                    Selected ({files.length})
                  </p>
                  <ul className="space-y-2 max-h-64 overflow-y-auto">
                    {files.map((file, index) => (
                      <li
                        key={index}
                        className="upload-file-item flex items-center gap-2"
                      >
                        <FileVideo className="w-5 h-5 text-brand shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="truncate">{file.name}</p>
                          <p className="caption text-light-200">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveFile(index)}
                          className="upload-remove-btn"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Video title */}
              <div className="upload-field mt-4">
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

              {/* Footage date */}
              <div className="upload-field mt-4">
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
            <div className="upload-modal-footer mt-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleUpload}
                disabled={!files.length || isUploading}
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