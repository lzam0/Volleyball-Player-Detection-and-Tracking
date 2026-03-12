"use client";

import React, { createContext, useContext, useState } from "react";

interface AnalysisContextType {
  activeFileId: string | null;
  setActiveFileId: (id: string | null) => void;
}

const AnalysisContext = createContext<AnalysisContextType>({
  activeFileId: null,
  setActiveFileId: () => { },
});

// Provider for the analysis context
export const AnalysisProvider = ({ children }: { children: React.ReactNode }) => {
  const [activeFileId, setActiveFileId] = useState<string | null>(null);

  return (
    <AnalysisContext.Provider value={{ activeFileId, setActiveFileId }}>
      {children}
    </AnalysisContext.Provider>
  );
};

// Hook to use the analysis context
export const useAnalysis = () => useContext(AnalysisContext);
