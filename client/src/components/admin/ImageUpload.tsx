import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, Link2, X } from "lucide-react";

interface ImageUploadProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  testId?: string;
  required?: boolean;
}

export default function ImageUpload({ label, value, onChange, placeholder, testId, required }: ImageUploadProps) {
  const [uploadMethod, setUploadMethod] = useState<'url' | 'file'>('url');
  const [previewUrl, setPreviewUrl] = useState(value);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Create object URL for preview
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      
      // Convert to base64 for storage (or upload to cloud storage)
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        onChange(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlChange = (url: string) => {
    setPreviewUrl(url);
    onChange(url);
  };

  const clearImage = () => {
    if (required) {
      return; // Don't allow clearing required fields
    }
    setPreviewUrl('');
    onChange('');
  };

  return (
    <div className="space-y-4">
      <Label>{label}</Label>
      
      <Tabs value={uploadMethod} onValueChange={(v) => setUploadMethod(v as 'url' | 'file')}>
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="url" data-testid={`${testId}-tab-url`}>
            <Link2 className="h-4 w-4 mr-2" />
            URL Gir
          </TabsTrigger>
          <TabsTrigger value="file" data-testid={`${testId}-tab-file`}>
            <Upload className="h-4 w-4 mr-2" />
            Dosya Yükle
          </TabsTrigger>
        </TabsList>

        <TabsContent value="url" className="space-y-2">
          <Input
            type="url"
            value={value}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder={placeholder || "https://example.com/image.jpg"}
            data-testid={`${testId}-input-url`}
            required={required && uploadMethod === 'url'}
          />
          <p className="text-sm text-muted-foreground">
            Görsel URL'sini yapıştırın
          </p>
        </TabsContent>

        <TabsContent value="file" className="space-y-2">
          <div className="flex items-center gap-2">
            <Input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              data-testid={`${testId}-input-file`}
              required={required && uploadMethod === 'file' && !value}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Bilgisayarınızdan bir görsel seçin (JPG, PNG, WebP)
          </p>
        </TabsContent>
      </Tabs>

      {/* Preview */}
      {previewUrl && (
        <Card className="p-4 relative">
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 h-8 w-8"
            onClick={clearImage}
            data-testid={`${testId}-button-clear`}
          >
            <X className="h-4 w-4" />
          </Button>
          <div className="aspect-video bg-muted rounded-lg overflow-hidden">
            <img
              src={previewUrl}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect width="400" height="300" fill="%23ddd"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="18" fill="%23999"%3EGörsel yüklenemedi%3C/text%3E%3C/svg%3E';
              }}
              data-testid={`${testId}-preview`}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
