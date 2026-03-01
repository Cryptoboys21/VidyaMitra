import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Camera, Upload } from "lucide-react";

interface PageItem {
  file: File;
  preview: string;
}

interface MultiPageStripProps {
  pages: PageItem[];
  onRemovePage: (index: number) => void;
  onAddMore: (method: "camera" | "upload") => void;
  maxPages?: number;
}

export default function MultiPageStrip({
  pages,
  onRemovePage,
  onAddMore,
  maxPages = 10,
}: MultiPageStripProps) {
  if (pages.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">
          Pages captured: {pages.length}
        </p>
        {pages.length < maxPages && (
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onAddMore("camera")}
            >
              <Camera className="h-3 w-3 mr-1" />
              Add
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onAddMore("upload")}
            >
              <Upload className="h-3 w-3 mr-1" />
              Add
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {pages.map((page, i) => (
          <div
            key={i}
            className="relative flex-shrink-0 w-20 h-28 rounded-md border border-border overflow-hidden group"
          >
            <img
              src={page.preview}
              alt={`Page ${i + 1}`}
              className="w-full h-full object-cover"
            />
            <Badge
              variant="secondary"
              className="absolute bottom-1 left-1 text-[10px] px-1 py-0"
            >
              {i + 1}
            </Badge>
            <button
              onClick={() => onRemovePage(i)}
              className="absolute top-0.5 right-0.5 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}

        {pages.length < maxPages && (
          <button
            onClick={() => onAddMore("camera")}
            className="flex-shrink-0 w-20 h-28 rounded-md border-2 border-dashed border-border flex items-center justify-center hover:border-primary/50 transition-colors"
          >
            <Plus className="h-5 w-5 text-muted-foreground" />
          </button>
        )}
      </div>
    </div>
  );
}
