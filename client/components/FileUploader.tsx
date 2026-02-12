"use client"

import React, { useCallback, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { X } from "lucide-react";
import Image from "next/image";
import { toast, Toaster } from "sonner";

interface FileUploaderProps {
  className?: string;
}

const FileUploader = ({ className }: FileUploaderProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1GB

  // Handle accepted files
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    setFiles((prev) => [...prev, ...acceptedFiles]);
  }, []);

  // Handle rejected files
  const onDropRejected = useCallback((rejectedFiles: FileRejection[]) => {
    rejectedFiles.forEach(({ file, errors }) => {
      errors.forEach((e) => {
        if (e.code === "file-too-large") {
          toast.error(`Rejected ${file.name}: File exceeds 1GB limit`);
        }
        if (e.code === "file-invalid-type") {
          toast.error(`Rejected ${file.name}: Not a supported video format`);
        }
      });
    });
  }, []);

  const { getInputProps, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      "video/*": [".mp4", ".mov", ".avi", ".mkv", ".webm", ".ogg"],
    },
    maxSize: MAX_FILE_SIZE,
    multiple: true,
    noClick: true, // disable automatic click
    noKeyboard: true,
  });

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!files.length || isUploading) return;
    setIsUploading(true);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const res = await fetch("http://localhost:5000/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      console.log("Upload success:", data);

      toast.success(`Uploaded ${files.length} file(s) successfully`);
      setFiles([]); // clear files
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={cn("file-uploader-container", className)}>
      {/* Notifcations */}
      <Toaster position="bottom-right" richColors />

      {/* Hidden input for dropzone */}
      <input {...getInputProps()} />

      {/* Select Video Button */}
      <Button type="button" className="uploader-button" onClick={open}>
        <Image src="/assets/icons/upload.svg" alt="upload" width={24} height={24} />
        <span className="ml-2">Select Video</span>
      </Button>

      {/* Preview list + Confirm Upload */}
      {files.length > 0 && (
        <div className="uploader-preview-list mt-4">
          <h4 className="h4 text-light-100">Selected ({files.length})</h4>

          <ul className="space-y-3 mt-4">
            {files.map((file, index) => (
              <li key={index} className="uploader-preview-item flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <div className="thumbnail">
                    <Image src="/assets/icons/file-video.svg" alt="video" width={24} height={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="preview-item-name">{file.name}</p>
                    <p className="caption text-light-200">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleRemoveFile(index)}
                  className="remove-icon p-2 hover:bg-light-300 rounded-full transition-colors"
                >
                  <X className="w-4 h-4 text-light-100" />
                </button>
              </li>
            ))}
          </ul>
          
          {/* Confirm Upload */}
          <Button
            onClick={handleUpload}
            className="w-full mt-4 form-submit-button"
            disabled={isUploading}
          >
            {isUploading ? "Uploading..." : `Confirm Upload (${files.length})`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
