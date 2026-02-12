"use client"

import React, { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { X } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner"

interface FileUploaderProps {
  className?: string;
}

const FileUploader = ({ className }: FileUploaderProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // Validate files on drop
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const allowedTypes = [
      "video/mp4",
      "video/mov",
      "video/avi",
      "video/mkv",
      "video/webm",
      "video/ogg",
    ];

    const validFiles: File[] = [];
    const rejectedFiles: string[] = [];

    acceptedFiles.forEach((file) => {
      if (allowedTypes.includes(file.type)) {
        validFiles.push(file);
      } else {
        rejectedFiles.push(file.name);
      }
    });

    if (rejectedFiles.length > 0) {
      toast.error(
        `These files were rejected: ${rejectedFiles.join(", ")}`
      );
    }

    setFiles((prev) => [...prev, ...validFiles]);
  }, []);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      "video/*": [".mp4", ".mov", ".avi", ".mkv", ".webm", ".ogg"],
    },
    maxSize: 1024 * 1024 * 1024, // 1GB
    multiple: true,
  });

  // Remove a file before upload
  const handleRemoveFile = (indexToRemove: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== indexToRemove));
  };

  // Upload files to backend
  const handleUpload = async () => {
    if (!files.length || isUploading) return;

    setIsUploading(true);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const res = await fetch('http://localhost:5000/upload', {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Upload failed");

      const data = await res.json();
      console.log("Upload success:", data);

      toast.success(`Uploaded ${files.length} file(s) successfully`);
      setFiles([]); // clear selected files
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div {...getRootProps()} className="cursor-pointer">
      <input {...getInputProps()} />
      <Button type="button" className={cn("uploader-button", className)}>
        <Image
          src="/assets/icons/upload.svg"
          alt="upload"
          width={24}
          height={24}
        />
        <span className="ml-2">Upload</span>
      </Button>

      {files.length > 0 && (
        <div className="uploader-preview-list mt-4">
          <h4 className="h4 text-light-100">Selected ({files.length})</h4>

          <ul className="space-y-3 mt-4">
            {files.map((file, index) => (
              <li
                key={index}
                className="uploader-preview-item flex items-center justify-between"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="thumbnail">
                    <Image
                      src="/assets/icons/file-video.svg"
                      alt="video"
                      width={24}
                      height={24}
                    />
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
