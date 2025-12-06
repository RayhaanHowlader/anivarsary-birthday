import React, { useCallback } from 'react';
import { Upload, FileSpreadsheet } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  onFileUpload: (file: File) => void;
}

export function FileUpload({ onFileUpload }: FileUploadProps) {
  const [isDragging, setIsDragging] = React.useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0 && (files[0].name.endsWith('.xlsx') || files[0].name.endsWith('.csv'))) {
      onFileUpload(files[0]);
    }
  }, [onFileUpload]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFileUpload(files[0]);
    }
  }, [onFileUpload]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-300 ease-in-out",
        isDragging 
          ? "border-primary bg-primary/5 scale-[1.02]" 
          : "border-border bg-card hover:border-primary/50 hover:bg-accent/50",
        "h-64 flex flex-col items-center justify-center cursor-pointer group"
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => document.getElementById('file-upload')?.click()}
      data-testid="drop-zone"
    >
      <input
        type="file"
        id="file-upload"
        className="hidden"
        accept=".xlsx,.csv"
        onChange={handleFileInput}
        data-testid="input-file"
      />
      
      <div className="z-10 flex flex-col items-center gap-4 text-center p-6">
        <div className={cn(
          "p-4 rounded-full bg-primary/10 text-primary transition-transform duration-500",
          "group-hover:scale-110 group-hover:rotate-3"
        )}>
          <FileSpreadsheet className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-foreground">Upload Employee Data</h3>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Drag and drop your file here, or click to browse.
            <br />
            <span className="text-xs opacity-70">(Supported formats: .xlsx, .csv)</span>
          </p>
        </div>
      </div>

      {/* Decorative background elements */}
      <div className="absolute -right-10 -top-10 w-40 h-40 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-blue-500/5 rounded-full blur-3xl" />
    </div>
  );
}
