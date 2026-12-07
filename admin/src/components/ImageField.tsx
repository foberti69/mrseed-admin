import React, { useEffect, useRef, useState } from 'react';
import { adminApi } from '../api';
import type { StorageItem } from '../types';

interface ImageFieldProps {
  id?: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: 'products' | 'banks';
  placeholder?: string;
}

export function ImageField({
  id,
  label,
  value,
  onChange,
  folder = 'products',
  placeholder = 'https://... o subí / elegí desde Storage',
}: ImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLDialogElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loadingStorage, setLoadingStorage] = useState(false);
  const [storageConfigured, setStorageConfigured] = useState(true);
  const [items, setItems] = useState<StorageItem[]>([]);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    const dlg = pickerRef.current;
    if (!dlg) return;
    if (pickerOpen) {
      if (!dlg.open) dlg.showModal();
      setLoadingStorage(true);
      setErrMsg('');
      adminApi
        .listStorage('all')
        .then((res) => {
          setStorageConfigured(res.configured);
          setItems(res.items || []);
        })
        .catch((err) => setErrMsg(err instanceof Error ? err.message : 'Error cargando Storage'))
        .finally(() => setLoadingStorage(false));
    } else if (dlg.open) {
      dlg.close();
    }
  }, [pickerOpen]);

  useEffect(() => {
    const dlg = pickerRef.current;
    if (!dlg) return;
    const onClose = () => setPickerOpen(false);
    dlg.addEventListener('close', onClose);
    return () => dlg.removeEventListener('close', onClose);
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrMsg('');
    try {
      const uploaded = await adminApi.uploadStorage(file, folder);
      onChange(uploaded.url);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-semibold text-on-surface-muted">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-sage hover:bg-primary-container text-primary text-[11px] font-semibold transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              perm_media
            </span>
            Elegir de Storage
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container hover:opacity-90 text-on-secondary-container text-[11px] font-semibold transition-opacity disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              cloud_upload
            </span>
            {uploading ? 'Subiendo...' : 'Subir imagen'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {value ? (
          <img
            src={value}
            alt="Vista previa"
            className="w-10 h-10 rounded object-cover border border-outline-subtle bg-surface-sage shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded border border-dashed border-outline bg-surface-sage/60 flex items-center justify-center text-on-surface-muted shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              image
            </span>
          </div>
        )}
        <input
          id={id}
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,.avif,image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {errMsg && <p className="text-xs text-error">{errMsg}</p>}

      {/* Native <dialog> Storage Picker */}
      <dialog
        ref={pickerRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        aria-labelledby={`${id || label}-picker-title`}
        className="w-full max-w-2xl max-h-[82vh] rounded-lg border border-outline-subtle bg-surface-card p-0 shadow-elevated text-on-surface open:flex open:flex-col"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-outline-subtle shrink-0">
          <h1 id={`${id || label}-picker-title`} className="font-headline text-base font-bold">
            Elegir imagen de Supabase Storage
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                cloud_upload
              </span>
              Subir nueva
            </button>
            <button
              type="button"
              onClick={() => pickerRef.current?.close()}
              aria-label="Cerrar selector"
              className="w-8 h-8 rounded bg-surface-sage hover:bg-primary-container flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {loadingStorage ? (
            <p className="text-sm text-on-surface-muted text-center py-8">Cargando imágenes...</p>
          ) : !storageConfigured ? (
            <div className="p-4 rounded-md bg-tertiary-container/60 border border-tertiary/30 text-sm text-on-surface">
              <p className="font-semibold mb-1">Supabase Storage aún no está configurado en el servidor</p>
              <p className="text-xs text-on-surface-muted">
                Agregá <code>SUPABASE_URL</code> y <code>SUPABASE_SERVICE_ROLE_KEY</code> en Render →{' '}
                <code>mrseed-api</code> → Environment para habilitar la subida y galería de imágenes.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm font-semibold text-on-surface mb-1">No hay imágenes en el bucket todavía</p>
              <p className="text-xs text-on-surface-muted mb-4">
                Subí tu primera foto (.jpg, .png, .webp) para reutilizarla en productos y bancos.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded bg-primary text-on-primary text-xs font-semibold"
              >
                Subir imagen ahora
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    onChange(item.url);
                    pickerRef.current?.close();
                  }}
                  className="group text-left rounded-md border border-outline-subtle hover:border-primary overflow-hidden bg-surface-sage/40 transition-colors"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-24 object-cover bg-surface-sage group-hover:scale-[1.03] transition-transform"
                  />
                  <div className="p-2">
                    <p className="text-[11px] font-semibold text-on-surface truncate">{item.name}</p>
                    <p className="text-[10px] text-on-surface-muted truncate">{item.path}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
