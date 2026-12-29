import type { Editor } from '@tiptap/react';
import { Image as ImageIcon, Loader2, Upload } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { fileIdFromUrl } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/crd/primitives/dialog';
import { Input } from '@/crd/primitives/input';
import { Label } from '@/crd/primitives/label';
import { fileImageSource } from './fileImageSource';
import { isEditorReady } from './isEditorReady';
import type { AttachImageSource } from './sharedExtensions';

type ToolbarImageDialogProps = {
  editor: Editor;
  /** When provided, the dialog shows an upload button. Returns the source to store. */
  onImageUpload?: (file: File) => Promise<string>;
  attachImageSource?: AttachImageSource;
  onError?: (message: string) => void;
};

export function ToolbarImageDialog({ editor, onImageUpload, attachImageSource, onError }: ToolbarImageDialogProps) {
  const { t } = useTranslation('crd-markdown');
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState('');
  const [uploadedSource, setUploadedSource] = useState<string>();
  const [alt, setAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const srcInputId = useId();
  const altInputId = useId();

  if (!isEditorReady(editor)) return null;

  const reset = () => {
    setSrc('');
    setUploadedSource(undefined);
    setAlt('');
    setUploading(false);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) reset();
  };

  const handleInsert = async () => {
    const trimmed = src.trim();
    if (!trimmed) return;
    const attachment = uploadedSource ? undefined : attachImageSource?.(trimmed);
    if (!uploadedSource && !attachment && !/^https?:\/\//i.test(trimmed)) {
      onError?.(t('editor.image.invalidUrl'));
      return;
    }
    let source = uploadedSource ?? trimmed;
    if (attachment) {
      setUploading(true);
      try {
        source = await attachment;
      } catch (err) {
        onError?.(err instanceof Error ? err.message : t('editor.image.uploadError'));
        return;
      } finally {
        setUploading(false);
      }
    }
    if (!isEditorReady(editor)) return;
    editor.chain().focus().setImage({ src: source, alt: alt.trim() }).run();
    setOpen(false);
    reset();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImageUpload) return;
    setUploading(true);
    try {
      const source = await onImageUpload(file);
      const displaySource = fileImageSource(source);
      setUploadedSource(displaySource !== source || fileIdFromUrl(source) ? source : undefined);
      setSrc(displaySource);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : t('editor.image.uploadError'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild={true}>
        <button
          type="button"
          className="h-8 w-8 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          aria-label={t('editor.image.insert')}
        >
          <ImageIcon className="w-4 h-4" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent
        // z-[130] keeps this above the highest dialog tier that can host the
        // editor — the elevated focused-task edit dialog on a Tasks board sits at
        // z-[120]; at the old z-[70] the image dialog opened behind it.
        className="z-[130] sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden"
        overlayClassName="z-[130]"
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{t('editor.image.dialogTitle')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 flex-1 min-h-0 overflow-y-auto">
          <div className="space-y-1">
            <Label htmlFor={srcInputId}>{t('editor.image.url')}</Label>
            <Input
              id={srcInputId}
              type="url"
              value={src}
              onChange={event => {
                setUploadedSource(undefined);
                setSrc(event.target.value);
              }}
              placeholder={t('editor.link.placeholder')}
              disabled={uploading}
            />
          </div>
          {onImageUpload && (
            <>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-busy={uploading}
                className="w-full"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" aria-hidden="true" />
                )}
                {uploading ? t('editor.image.uploading') : t('editor.image.uploadFile')}
              </Button>
            </>
          )}
          <div className="space-y-1">
            <Label htmlFor={altInputId}>{t('editor.image.alt')}</Label>
            <Input
              id={altInputId}
              value={alt}
              onChange={e => setAlt(e.target.value)}
              placeholder={t('editor.image.altPlaceholder')}
              disabled={uploading}
            />
          </div>
        </div>
        <DialogFooter className="shrink-0">
          <Button variant="ghost" onClick={() => handleOpenChange(false)} disabled={uploading}>
            {t('editor.cancel')}
          </Button>
          <Button {...dialogSubmitMarker} onClick={handleInsert} disabled={uploading || !src.trim()}>
            {t('editor.insert')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
