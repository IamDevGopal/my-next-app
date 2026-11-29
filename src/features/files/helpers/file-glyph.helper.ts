import { FileArchive, FileSpreadsheet, FileText, Image, Paperclip } from "lucide-react";

export function fileGlyph(mimeType: string) {
  if (mimeType.startsWith("image/")) return Image;
  if (mimeType.includes("zip") || mimeType.includes("gzip")) return FileArchive;
  if (mimeType.includes("csv") || mimeType.includes("spreadsheet")) return FileSpreadsheet;
  if (mimeType.startsWith("text/") || mimeType === "application/pdf") return FileText;
  return Paperclip;
}
