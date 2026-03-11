import { useState, useRef, useEffect } from "react";
import { Maximize2, Trash2, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const POINT_DESCRIPTIONS = [
  "Top-left corner of court",
  "Top-right corner of court",
  "Bottom-left corner of court",
  "Bottom-right corner of court",
  "Left net end",
  "Right net end",
  "Left attack line front",
  "Left attack line back",
  "Right attack line front",
  "Right attack line back",
];

type Point = {
  normX: number; // 0 to 1 relative to image width
  normY: number; // 0 to 1 relative to image height
  x: number;     // Natural coordinate (original image scale)
  y: number;     // Natural coordinate (original image scale)
  description: string;
};

// ── Shared annotation canvas ──────────────────────────────────────────────────
const AnnotateFrame = ({
  frameData,
  points,
  setPoints,
}: {
  frameData: string;
  points: Point[];
  setPoints: (p: Point[]) => void;
}) => {
  const imgRef = useRef<HTMLImageElement>(null);

  // Handle click to add point
  const handleClick = (e: React.MouseEvent) => {
    if (points.length >= 10) return;
    const img = imgRef.current;
    if (!img) return;

    // Calculate click position relative to the image
    const rect = img.getBoundingClientRect();
    const displayX = e.clientX - rect.left;
    const displayY = e.clientY - rect.top;

    // Normalized coordinates (0-1) relative to the rendered image
    const normX = displayX / rect.width;
    const normY = displayY / rect.height;

    // Natural coordinates (scaled to actual image resolution)
    const x = normX * img.naturalWidth;
    const y = normY * img.naturalHeight;

    setPoints([
      ...points,
      {
        normX,
        normY,
        x,
        y,
        description: POINT_DESCRIPTIONS[points.length],
      },
    ]);
  };

  return (
    // Outer container centers the image within the available space
    <div className="w-full h-full flex items-center justify-center overflow-hidden">

      {/* Inner wrapper shrink-wraps exactly to the image — dots are relative to this */}
      <div
        className="relative"
        style={{ cursor: points.length < 10 ? "crosshair" : "default", lineHeight: 0 }}
      >
        <img
          ref={imgRef}
          src={frameData}
          onClick={handleClick}
          alt="Court frame"
          className="block max-w-full max-h-full select-none"
          style={{ maxHeight: "inherit" }}
          draggable={false}
        />

        {/* Point dots — % is now relative to the image itself, not a larger container */}
        {points.map((p, i) => (
          <div
            key={i}
            title={`${i + 1}. ${p.description}`}
            className="absolute flex items-center justify-center rounded-full text-white font-bold pointer-events-none z-10 select-none"
            style={{
              left: `${p.normX * 100}%`,
              top: `${p.normY * 100}%`,
              transform: "translate(-50%, -50%)",
              width: 22,
              height: 22,
              fontSize: 11,
              backgroundColor: "#ef4444",
              border: "2px solid white",
              boxShadow: "0 0 8px rgba(0,0,0,0.4)",
            }}
          >
            {i + 1}
          </div>
        ))}

        {/* Next point hint */}
        {points.length < 10 && (
          <div className="absolute bottom-3 left-3 bg-dark-200/80 text-white rounded-lg px-3 py-2 pointer-events-none z-10 backdrop-blur-sm">
            <p className="text-xs font-semibold">Next: {POINT_DESCRIPTIONS[points.length]}</p>
            <p className="text-xs opacity-60 mt-0.5">{points.length}/10 points selected</p>
          </div>
        )}

        {points.length === 10 && (
          <div className="absolute bottom-3 left-3 bg-emerald-500/90 text-white rounded-lg px-3 py-2 pointer-events-none z-10 backdrop-blur-sm flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <p className="text-xs font-semibold">All 10 points selected</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Main embeddable component ─────────────────────────────────────────────────
const Annotate = ({
  fileId,
  onConfirm,
}: {
  fileId?: string;
  onConfirm?: (points: Omit<Point, "displayX" | "displayY">[]) => void;
}) => {
  const [frameData, setFrameData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [points, setPoints] = useState<Point[]>([]);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const fetchFrame = async () => {
      if (!fileId) { setLoading(false); return; }
      try {
        setLoading(true);
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/files/${fileId}/random-frame`);
        const data = await res.json();
        if (data.frameData) setFrameData(data.frameData);
      } catch (err) {
        console.error("Error fetching frame:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchFrame();
  }, [fileId]);

  const handleClear = () => setPoints([]);

  const handleConfirm = () => {
    if (points.length !== 10) return;
    onConfirm?.(points.map(({ x, y, description }) => ({ x, y, description })));
    if (fullscreen) setFullscreen(false);
  };

  // ── Shared action buttons (single source of truth) ────────────────────────
  const ActionButtons = ({ inModal = false }: { inModal?: boolean }) => (
    <div className={cn("flex items-center gap-2", inModal ? "" : "justify-between w-full")}>
      {!inModal && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setFullscreen(true)}
          className="text-light-100 hover:text-dark-200 gap-1.5 h-8"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Full screen
        </Button>
      )}
      <div className="flex items-center gap-2 ml-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={handleClear}
          disabled={points.length === 0}
          className="gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Points
        </Button>
        <Button
          size="sm"
          onClick={handleConfirm}
          disabled={points.length !== 10}
          className="shad-submit-btn gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Confirm 10 Points
        </Button>
      </div>
    </div>
  );

  // ── Fullscreen modal ──────────────────────────────────────────────────────
  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-light-300 shrink-0">
          <div>
            <h2 className="h4 text-dark-200">Court Annotation</h2>
            <p className="caption text-light-100 mt-0.5">
              Click to place each of the 10 court reference points in order
            </p>
          </div>

          {/* Point progress pills */}
          <div className="flex items-center gap-1.5 mx-6">
            {POINT_DESCRIPTIONS.map((desc, i) => (
              <div
                key={i}
                title={desc}
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
                  i < points.length
                    ? "bg-emerald-500 border-emerald-400 text-white"
                    : i === points.length
                      ? "bg-brand border-brand text-white"
                      : "bg-light-400 border-light-300 text-light-200"
                )}
              >
                {i + 1}
              </div>
            ))}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFullscreen(false)}
            className="h-8 w-8 p-0 text-light-200 hover:text-dark-200"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <Separator />

        {/* Frame — fills remaining space */}
        <div className="flex-1 relative bg-light-400/50 min-h-0">
          {frameData ? (
            <AnnotateFrame
              frameData={frameData}
              points={points}
              setPoints={setPoints}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center body-2 text-light-200">
              No frame available
            </div>
          )}
        </div>

        <Separator />

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0 bg-white border-t border-light-300">
          <p className="caption text-light-100">
            {points.length < 10
              ? `Next: ${POINT_DESCRIPTIONS[points.length]}`
              : "All 10 points placed — ready to confirm"}
          </p>
          <ActionButtons inModal />
        </div>
      </div>
    );
  }

  // ── Inline view ───────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Frame */}
      <div className="relative w-full rounded-xl overflow-hidden border border-light-300 bg-light-400/30"
        style={{ aspectRatio: "16/9" }}
      >
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center body-2 text-light-200">
            Loading frame...
          </div>
        ) : frameData ? (
          <AnnotateFrame
            frameData={frameData}
            points={points}
            setPoints={setPoints}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center body-2 text-light-200">
            No frame available
          </div>
        )}
      </div>

      {/* Controls */}
      <ActionButtons />
    </div>
  );
};

export default Annotate;