"use client";

import { useAnalysis } from "@/context/AnalysisContext";
import AnalysisProgressWidget from "./AnalysisProgressWidget";
import { toast } from "sonner";

// Global analysis progress component
export default function GlobalAnalysisProgress() {
  // Get the active file ID from the analysis context
  const { activeFileId, setActiveFileId } = useAnalysis();

  // If there is no active file ID, return null
  if (!activeFileId) return null;

  // Render the analysis progress widget
  return (
    <AnalysisProgressWidget
      // Pass the active file ID to the analysis progress widget
      fileId={activeFileId}

      // Pass the event source URL to the analysis progress widget
      eventSourceUrl={`${process.env.NEXT_PUBLIC_API_URL}/analyse/progress?fileId=${activeFileId}`}

      // Pass the onCancel callback to the analysis progress widget
      onCancel={() => {
        setActiveFileId(null);
        toast.info("Analysis cancelled.");
      }}

      // Pass the onDismiss callback to the analysis progress widget
      onDismiss={() => setActiveFileId(null)}

      // Pass the onComplete callback to the analysis progress widget
      onComplete={(result) => {
        console.log("Analysis Output:", result);
        setActiveFileId(null);

        // Success Message
        toast.success("Analysis Complete", {
          description: "Your video has been successfully processed.",
        });
      }}
    />
  );
}
