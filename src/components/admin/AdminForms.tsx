import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { uploadAdminFile } from '../../lib/api.ts';

export const inputCls =
  'w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50';

export const labelCls = 'block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1';

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelCls}>
        {label}
      </label>
      {children}
    </div>
  );
}

export function UploadButton({
  label = 'Upload file',
  category = 'general',
  accept = '.png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.txt,.md',
  onUploaded,
}: {
  label?: string;
  category?: string;
  accept?: string;
  onUploaded: (publicUrl: string, originalName: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      const res = await uploadAdminFile(file, category);
      onUploaded(res.file.publicUrl, res.file.originalName);
    } catch (uploadErr) {
      setErr(uploadErr instanceof Error ? uploadErr.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
      >
        <Upload className="w-3.5 h-3.5" />
        <span>{busy ? 'Uploading...' : label}</span>
      </button>
      {err && <span className="text-[11px] text-red-600 dark:text-red-400">{err}</span>}
    </div>
  );
}
