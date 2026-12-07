import React, { useEffect, useRef, useState } from 'react';
import type { Bank } from '../types';
import { ImageField } from './ImageField';

interface BankModalProps {
  open: boolean;
  bank: Bank | null;
  onClose: () => void;
  onSave: (data: Omit<Bank, 'id' | 'product_count'>, id?: number) => Promise<void>;
}

export function BankModal({ open, bank, onClose, onSave }: BankModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [originType, setOriginType] = useState<'nacional' | 'importado'>('nacional');
  const [country, setCountry] = useState('Argentina');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [inaseRegistered, setInaseRegistered] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (bank) {
      setName(bank.name);
      setSlug(bank.slug);
      setOriginType(bank.origin_type);
      setCountry(bank.country);
      setTagline(bank.tagline);
      setDescription(bank.description);
      setLogoUrl(bank.logo_url || '');
      setInaseRegistered(bank.inase_registered);
      setIsActive(bank.is_active);
    } else {
      setName('');
      setSlug('');
      setOriginType('nacional');
      setCountry('Argentina');
      setTagline('');
      setDescription('');
      setLogoUrl('');
      setInaseRegistered(true);
      setIsActive(true);
    }
    setError('');
  }, [bank, open]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const handleClose = () => onClose();
    dlg.addEventListener('close', handleClose);
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const outside = (e: PointerEvent) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dlg.close();
      };
      dlg.addEventListener('pointerdown', onDown);
      dlg.addEventListener('pointerup', onUp);
      return () => {
        dlg.removeEventListener('close', handleClose);
        dlg.removeEventListener('pointerdown', onDown);
        dlg.removeEventListener('pointerup', onUp);
      };
    }
    return () => dlg.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          name,
          slug,
          origin_type: originType,
          country,
          tagline,
          description,
          inase_registered: inaseRegistered,
          is_active: isActive,
          logo_url: logoUrl,
        },
        bank?.id
      );
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar banco');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="bank-modal-title"
      className="w-full max-w-lg rounded-lg border border-outline-subtle bg-surface-card p-0 shadow-elevated text-on-surface"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-outline-subtle">
        <h1 id="bank-modal-title" className="font-headline text-lg font-bold text-on-surface">
          {bank ? `Editar Banco: ${bank.name}` : 'Nuevo Banco de Semillas'}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Cerrar diálogo"
          className="w-8 h-8 rounded bg-surface-sage hover:bg-primary-container flex items-center justify-center"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
        {error && (
          <div className="p-3 rounded bg-error/10 border border-error/30 text-error text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bk-name" className="block text-xs font-semibold text-on-surface-muted mb-1">
              Nombre del Banco *
            </label>
            <input
              id="bk-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: BSF Seeds"
              className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="bk-slug" className="block text-xs font-semibold text-on-surface-muted mb-1">
              Slug URL (opcional)
            </label>
            <input
              id="bk-slug"
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="bsf-seeds"
              className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bk-origin" className="block text-xs font-semibold text-on-surface-muted mb-1">
              Menú / Origen *
            </label>
            <select
              id="bk-origin"
              value={originType}
              onChange={(e) => setOriginType(e.target.value as 'nacional' | 'importado')}
              className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              <option value="nacional">Banco Nacional</option>
              <option value="importado">Banco Importado</option>
            </select>
          </div>
          <div>
            <label htmlFor="bk-country" className="block text-xs font-semibold text-on-surface-muted mb-1">
              País *
            </label>
            <input
              id="bk-country"
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Argentina / España"
              className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="bk-tagline" className="block text-xs font-semibold text-on-surface-muted mb-1">
            Subtítulo para Mega-Menú
          </label>
          <input
            id="bk-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Ej: Selección INASE · Río de la Plata"
            className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="bk-desc" className="block text-xs font-semibold text-on-surface-muted mb-1">
            Descripción
          </label>
          <textarea
            id="bk-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </div>

        <ImageField
          id="bk-logo"
          label="Logo del Banco (.jpg, .png, .webp)"
          folder="banks"
          value={logoUrl}
          onChange={setLogoUrl}
        />

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={inaseRegistered}
              onChange={(e) => setInaseRegistered(e.target.checked)}
              className="rounded border-outline text-primary focus:ring-primary"
            />
            Registrado en INASE
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-outline text-primary focus:ring-primary"
            />
            Visible en el Mega-Menú
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-outline-subtle">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="px-4 py-2 rounded border border-outline-subtle bg-surface-card text-sm font-semibold hover:bg-surface-sage"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? 'Guardando...' : 'Guardar Banco'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
