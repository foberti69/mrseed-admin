import React, { useEffect, useRef, useState } from 'react';
import type { Bank, Product, ProductVariant, SeedTechSheet, SupplyTechSheet } from '../types';
import { ImageField } from './ImageField';

interface ProductModalProps {
  open: boolean;
  product: Product | null;
  banks: Bank[];
  onClose: () => void;
  onSave: (data: Omit<Product, 'id'>, id?: number) => Promise<void>;
}

const DEFAULT_SEED_SHEET: SeedTechSheet = {
  inase_code: 'INASE-REG-2026',
  lineage: '',
  seed_type: 'fotoperiodica',
  sativa_pct: 50,
  indica_pct: 50,
  thc_min: 20,
  thc_max: 24,
  cbd_pct: 0.1,
  flowering_weeks: '8 - 9 semanas',
  harvest_outdoor_sh: 'Principios de Abril',
  yield_indoor: '500 g/m²',
  yield_outdoor: '800 g/planta',
  height_indoor: '1.00 - 1.30 m',
  height_outdoor: '1.80 - 2.20 m',
  terpenes: ['Cariofileno', 'Limoneno'],
  flavors: ['Cítrico', 'Tierra'],
  effects: { Euforia: 85, Relajación: 75 },
  grow_difficulty: 'media',
  recommended_pot_l: 15,
  cross_sell_tags: ['maceta-15l', 'sustrato-liviano'],
};

const DEFAULT_SUPPLY_SHEET: SupplyTechSheet = {
  stage: 'todo_ciclo',
  composition: '',
  is_organic: true,
  specs_json: { Volumen: '50L' },
};

export function ProductModal({ open, product, banks, onClose, onSave }: ProductModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState<Product['category']>('semillas');
  const [subcategory, setSubcategory] = useState('Feminizadas');
  const [bankId, setBankId] = useState<string>('');
  const [brand, setBrand] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [mainImageUrl, setMainImageUrl] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [shortDescription, setShortDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  const [variants, setVariants] = useState<ProductVariant[]>([
    { sku: '', presentation: 'Blíster x4', price_list: 50000, price_cash: 40000, stock: 10 },
  ]);

  const [seedSheet, setSeedSheet] = useState<SeedTechSheet>(DEFAULT_SEED_SHEET);
  const [terpenesInput, setTerpenesInput] = useState('Cariofileno, Limoneno');
  const [flavorsInput, setFlavorsInput] = useState('Cítrico, Tierra');
  const [supplySheet, setSupplySheet] = useState<SupplyTechSheet>(DEFAULT_SUPPLY_SHEET);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setCategory(product.category);
      setSubcategory(product.subcategory);
      setBankId(product.bank_id ? String(product.bank_id) : '');
      setBrand(product.brand);
      setName(product.name);
      setSlug(product.slug);
      setMainImageUrl(product.main_image_url);
      setGalleryUrls(
        (product.gallery_urls || []).filter((u) => u && u !== product.main_image_url)
      );
      setShortDescription(product.short_description);
      setIsFeatured(product.is_featured);
      setVariants(
        product.variants.length > 0
          ? product.variants.map((v) => ({ ...v }))
          : [{ sku: '', presentation: 'Blíster x4', price_list: 50000, price_cash: 40000, stock: 10 }]
      );
      if (product.tech_sheet) {
        setSeedSheet({ ...product.tech_sheet });
        setTerpenesInput((product.tech_sheet.terpenes || []).join(', '));
        setFlavorsInput((product.tech_sheet.flavors || []).join(', '));
      } else {
        setSeedSheet(DEFAULT_SEED_SHEET);
        setTerpenesInput(DEFAULT_SEED_SHEET.terpenes.join(', '));
        setFlavorsInput(DEFAULT_SEED_SHEET.flavors.join(', '));
      }
      if (product.supply_sheet) {
        setSupplySheet({ ...product.supply_sheet });
      } else {
        setSupplySheet(DEFAULT_SUPPLY_SHEET);
      }
    } else {
      setCategory('semillas');
      setSubcategory('Feminizadas');
      setBankId(banks[0] ? String(banks[0].id) : '');
      setBrand(banks[0]?.name || '');
      setName('');
      setSlug('');
      setMainImageUrl(
        'https://images.unsplash.com/photo-1603909223429-69bb7101f420?auto=format&fit=crop&w=900&q=80'
      );
      setGalleryUrls([]);
      setShortDescription('');
      setIsFeatured(false);
      setVariants([
        { sku: 'MRS-NEW-X4', presentation: 'Blíster x4', price_list: 50000, price_cash: 40000, stock: 10 },
      ]);
      setSeedSheet(DEFAULT_SEED_SHEET);
      setTerpenesInput(DEFAULT_SEED_SHEET.terpenes.join(', '));
      setFlavorsInput(DEFAULT_SEED_SHEET.flavors.join(', '));
      setSupplySheet(DEFAULT_SUPPLY_SHEET);
    }
    setError('');
  }, [product, open, banks]);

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

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const parsedBankId = category === 'semillas' && bankId ? Number(bankId) : null;
      const selectedBank = banks.find((b) => b.id === parsedBankId);

      const payload: Omit<Product, 'id'> = {
        category,
        subcategory,
        bank_id: parsedBankId,
        brand: brand || selectedBank?.name || 'MrSeed',
        name,
        slug,
        main_image_url: mainImageUrl,
        gallery_urls: [mainImageUrl, ...galleryUrls.filter(Boolean)].filter(
          (v, i, arr) => v && arr.indexOf(v) === i
        ),
        short_description: shortDescription,
        is_featured: isFeatured,
        variants: variants.map((v) => ({
          ...v,
          price_list: Number(v.price_list) || 0,
          price_cash: Number(v.price_cash) || Math.round((Number(v.price_list) || 0) * 0.8),
          stock: Number(v.stock) || 0,
        })),
        tech_sheet:
          category === 'semillas'
            ? {
                ...seedSheet,
                sativa_pct: Number(seedSheet.sativa_pct),
                indica_pct: Number(seedSheet.indica_pct),
                thc_min: Number(seedSheet.thc_min),
                thc_max: Number(seedSheet.thc_max),
                cbd_pct: Number(seedSheet.cbd_pct),
                recommended_pot_l: Number(seedSheet.recommended_pot_l) || 15,
                terpenes: terpenesInput
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
                flavors: flavorsInput
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              }
            : null,
        supply_sheet: category !== 'semillas' ? supplySheet : null,
      };
      await onSave(payload, product?.id);
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar producto');
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="prod-modal-title"
      className="w-full max-w-3xl max-h-[90vh] rounded-lg border border-outline-subtle bg-surface-card p-0 shadow-elevated text-on-surface open:flex open:flex-col"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-outline-subtle shrink-0">
        <h1 id="prod-modal-title" className="font-headline text-lg font-bold text-on-surface">
          {product ? `Editar Producto: ${product.name}` : 'Nuevo Producto & Ficha Técnica'}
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

      <form onSubmit={handleSubmit} className="overflow-y-auto p-6 flex flex-col gap-6">
        {error && (
          <div className="p-3 rounded bg-error/10 border border-error/30 text-error text-sm">
            {error}
          </div>
        )}

        {/* Section 1: General */}
        <section className="flex flex-col gap-4">
          <h2 className="font-headline text-sm font-bold text-primary uppercase tracking-wider">
            1. Información General
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="p-cat" className="block text-xs font-semibold text-on-surface-muted mb-1">
                Categoría *
              </label>
              <select
                id="p-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Product['category'])}
                className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
              >
                <option value="semillas">Semillas</option>
                <option value="sustratos">Sustratos y Tierras</option>
                <option value="fertilizantes">Fertilizantes</option>
                <option value="accesorios">Accesorios e Indoor</option>
              </select>
            </div>
            <div>
              <label htmlFor="p-sub" className="block text-xs font-semibold text-on-surface-muted mb-1">
                Subcategoría
              </label>
              <input
                id="p-sub"
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder="Feminizadas / Turba / Floración"
                className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            {category === 'semillas' ? (
              <div>
                <label htmlFor="p-bank" className="block text-xs font-semibold text-on-surface-muted mb-1">
                  Banco de Semillas
                </label>
                <select
                  id="p-bank"
                  value={bankId}
                  onChange={(e) => {
                    setBankId(e.target.value);
                    const b = banks.find((x) => String(x.id) === e.target.value);
                    if (b) setBrand(b.name);
                  }}
                  className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                >
                  <option value="">Sin banco</option>
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.origin_type})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="p-brand" className="block text-xs font-semibold text-on-surface-muted mb-1">
                  Marca Comercial
                </label>
                <input
                  id="p-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Top Crop / Cultivate"
                  className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <label htmlFor="p-name" className="block text-xs font-semibold text-on-surface-muted mb-1">
                Nombre del Producto *
              </label>
              <input
                id="p-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Gorilla Glue #4"
                className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <ImageField
              id="p-img"
              label="Imagen Principal (.jpg, .png, .webp)"
              folder="products"
              value={mainImageUrl}
              onChange={setMainImageUrl}
            />

            <div className="flex flex-col gap-2 bg-surface-sage/40 rounded-md p-3 border border-outline-subtle">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-on-surface-muted">
                  Galería adicional (opcional)
                </span>
                <button
                  type="button"
                  onClick={() => setGalleryUrls((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-card border border-outline-subtle text-primary text-[11px] font-semibold hover:bg-surface-sage"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    add_photo_alternate
                  </span>
                  Agregar foto
                </button>
              </div>
              {galleryUrls.map((url, idx) => (
                <div key={idx} className="flex items-end gap-2">
                  <div className="flex-1">
                    <ImageField
                      id={`p-gal-${idx}`}
                      label={`Foto adicional #${idx + 1}`}
                      folder="products"
                      value={url}
                      onChange={(newUrl) =>
                        setGalleryUrls((prev) => prev.map((u, i) => (i === idx ? newUrl : u)))
                      }
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Quitar foto"
                    onClick={() => setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 rounded text-error hover:bg-error/10 mb-0.5"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="p-desc" className="block text-xs font-semibold text-on-surface-muted mb-1">
              Descripción Comercial Corta
            </label>
            <textarea
              id="p-desc"
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="rounded border-outline text-primary focus:ring-primary"
            />
            Destacar en la página de inicio (Home)
          </label>
        </section>

        {/* Section 2: Variants */}
        <section className="flex flex-col gap-3 bg-surface-sage/70 rounded-md p-4 border border-outline-subtle">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-sm font-bold text-primary uppercase tracking-wider">
              2. Presentaciones, Precios ARS y Stock
            </h2>
            <button
              type="button"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  { sku: `MRS-${Date.now() % 10000}`, presentation: 'Blíster x7', price_list: 75000, price_cash: 60000, stock: 5 },
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1 rounded bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                add
              </span>
              Agregar variante
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end bg-surface-card p-3 rounded border border-outline-subtle"
              >
                <div className="col-span-1 sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-on-surface-muted mb-0.5">SKU</label>
                  <input
                    type="text"
                    required
                    value={v.sku}
                    onChange={(e) => updateVariant(idx, { sku: e.target.value })}
                    className="w-full rounded border border-outline-subtle bg-surface px-2 py-1.5 text-xs"
                  />
                </div>
                <div className="col-span-1 sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-on-surface-muted mb-0.5">
                    Presentación
                  </label>
                  <input
                    type="text"
                    required
                    value={v.presentation}
                    onChange={(e) => updateVariant(idx, { presentation: e.target.value })}
                    className="w-full rounded border border-outline-subtle bg-surface px-2 py-1.5 text-xs"
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-on-surface-muted mb-0.5">
                    Lista ARS
                  </label>
                  <input
                    type="number"
                    required
                    value={v.price_list}
                    onChange={(e) => {
                      const list = Number(e.target.value);
                      updateVariant(idx, { price_list: list, price_cash: Math.round(list * 0.8) });
                    }}
                    className="w-full rounded border border-outline-subtle bg-surface px-2 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-on-surface-muted mb-0.5">
                    Transf. (-20%)
                  </label>
                  <input
                    type="number"
                    required
                    value={v.price_cash}
                    onChange={(e) => updateVariant(idx, { price_cash: Number(e.target.value) })}
                    className="w-full rounded border border-outline-subtle bg-surface px-2 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-on-surface-muted mb-0.5">Stock</label>
                  <input
                    type="number"
                    required
                    value={v.stock}
                    onChange={(e) => updateVariant(idx, { stock: Number(e.target.value) })}
                    className="w-full rounded border border-outline-subtle bg-surface px-2 py-1.5 text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-1 sm:col-span-1 flex justify-end">
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Eliminar variante"
                      className="p-1.5 rounded text-error hover:bg-error/10"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Technical Sheet */}
        {category === 'semillas' ? (
          <section className="flex flex-col gap-4 bg-surface-sage/50 rounded-md p-4 border border-outline-subtle">
            <h2 className="font-headline text-sm font-bold text-primary uppercase tracking-wider">
              3. Ficha Técnica Agronómica (Semilla)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Código INASE</label>
                <input
                  type="text"
                  value={seedSheet.inase_code}
                  onChange={(e) => setSeedSheet({ ...seedSheet, inase_code: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Tipo de Semilla</label>
                <select
                  value={seedSheet.seed_type}
                  onChange={(e) =>
                    setSeedSheet({ ...seedSheet, seed_type: e.target.value as SeedTechSheet['seed_type'] })
                  }
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                >
                  <option value="fotoperiodica">Fotoperiódica</option>
                  <option value="autofloreciente">Autofloreciente</option>
                  <option value="fast">Fast Version</option>
                  <option value="cbd">CBD</option>
                  <option value="regular">Regular</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Dificultad</label>
                <select
                  value={seedSheet.grow_difficulty}
                  onChange={(e) =>
                    setSeedSheet({
                      ...seedSheet,
                      grow_difficulty: e.target.value as SeedTechSheet['grow_difficulty'],
                    })
                  }
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                >
                  <option value="facil">Fácil</option>
                  <option value="media">Media</option>
                  <option value="avanzada">Avanzada</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-muted mb-1">Linaje Genético</label>
              <input
                type="text"
                value={seedSheet.lineage}
                onChange={(e) => setSeedSheet({ ...seedSheet, lineage: e.target.value })}
                placeholder="Chem's Sister x Sour Dubb x Chocolate Diesel"
                className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Sativa %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={seedSheet.sativa_pct}
                  onChange={(e) => {
                    const s = Math.min(100, Math.max(0, Number(e.target.value)));
                    setSeedSheet({ ...seedSheet, sativa_pct: s, indica_pct: 100 - s });
                  }}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Índica %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={seedSheet.indica_pct}
                  onChange={(e) => setSeedSheet({ ...seedSheet, indica_pct: Number(e.target.value) })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">THC Min %</label>
                <input
                  type="number"
                  step="0.1"
                  value={seedSheet.thc_min}
                  onChange={(e) => setSeedSheet({ ...seedSheet, thc_min: Number(e.target.value) })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">THC Max %</label>
                <input
                  type="number"
                  step="0.1"
                  value={seedSheet.thc_max}
                  onChange={(e) => setSeedSheet({ ...seedSheet, thc_max: Number(e.target.value) })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">CBD %</label>
                <input
                  type="number"
                  step="0.1"
                  value={seedSheet.cbd_pct}
                  onChange={(e) => setSeedSheet({ ...seedSheet, cbd_pct: Number(e.target.value) })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Floración Indoor</label>
                <input
                  type="text"
                  value={seedSheet.flowering_weeks}
                  onChange={(e) => setSeedSheet({ ...seedSheet, flowering_weeks: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">
                  Cosecha Hemisferio Sur
                </label>
                <input
                  type="text"
                  value={seedSheet.harvest_outdoor_sh}
                  onChange={(e) => setSeedSheet({ ...seedSheet, harvest_outdoor_sh: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Producción Indoor</label>
                <input
                  type="text"
                  value={seedSheet.yield_indoor}
                  onChange={(e) => setSeedSheet({ ...seedSheet, yield_indoor: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Producción Exterior</label>
                <input
                  type="text"
                  value={seedSheet.yield_outdoor}
                  onChange={(e) => setSeedSheet({ ...seedSheet, yield_outdoor: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">
                  Terpenos (separados por coma)
                </label>
                <input
                  type="text"
                  value={terpenesInput}
                  onChange={(e) => setTerpenesInput(e.target.value)}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">
                  Sabores (separados por coma)
                </label>
                <input
                  type="text"
                  value={flavorsInput}
                  onChange={(e) => setFlavorsInput(e.target.value)}
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-3 bg-surface-sage/50 rounded-md p-4 border border-outline-subtle">
            <h2 className="font-headline text-sm font-bold text-primary uppercase tracking-wider">
              3. Ficha Técnica de Insumo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-muted mb-1">Etapa</label>
                <select
                  value={supplySheet.stage}
                  onChange={(e) =>
                    setSupplySheet({ ...supplySheet, stage: e.target.value as SupplyTechSheet['stage'] })
                  }
                  className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
                >
                  <option value="todo_ciclo">Todo el ciclo</option>
                  <option value="enraizamiento">Enraizamiento</option>
                  <option value="vegetativo">Vegetativo</option>
                  <option value="floracion">Floración</option>
                </select>
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supplySheet.is_organic}
                    onChange={(e) => setSupplySheet({ ...supplySheet, is_organic: e.target.checked })}
                    className="rounded border-outline text-primary focus:ring-primary"
                  />
                  Apto cultivo orgánico
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-muted mb-1">
                Composición / NPK
              </label>
              <textarea
                rows={2}
                value={supplySheet.composition}
                onChange={(e) => setSupplySheet({ ...supplySheet, composition: e.target.value })}
                className="w-full rounded border border-outline-subtle bg-surface-card px-3 py-1.5 text-sm"
              />
            </div>
          </section>
        )}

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
            {saving ? 'Guardando...' : 'Guardar Producto'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
