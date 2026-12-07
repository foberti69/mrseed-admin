import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { ProductCard } from '../components/ProductCard';
import type { Bank, Product } from '../types';

export function BankCatalogPage() {
  const { slug } = useParams<{ slug: string }>();
  const [bank, setBank] = useState<Bank | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [seedType, setSeedType] = useState('');
  const [thcFilter, setThcFilter] = useState('');
  const [flowerFilter, setFlowerFilter] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    const params: Record<string, string> = {};
    if (seedType) params.seed_type = seedType;
    if (thcFilter) params.thc = thcFilter;
    if (flowerFilter) params.flower = flowerFilter;

    api
      .getBankDetail(slug, params)
      .then((res) => {
        setBank(res.bank);
        setProducts(res.products);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Banco no encontrado'))
      .finally(() => setLoading(false));
  }, [slug, seedType, thcFilter, flowerFilter]);

  if (error) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-16 text-center">
        <h1 className="font-headline text-headline-md text-on-surface mb-2">Banco no encontrado</h1>
        <p className="text-body-md text-on-surface-muted mb-6">{error}</p>
        <Link to="/" className="bg-primary text-on-primary px-5 py-2.5 rounded font-label text-label-lg">
          Volver al Inicio
        </Link>
      </main>
    );
  }

  const bankAbbr = bank
    ? bank.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 3)
        .toUpperCase()
    : 'MRS';

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Ruta de navegación" className="flex items-center gap-2 text-body-sm text-on-surface-muted">
        <Link to="/" className="hover:text-primary">
          Inicio
        </Link>
        <span aria-hidden="true">&gt;</span>
        <Link
          to={`/catalogo?category=semillas&origin_type=${bank?.origin_type || 'importado'}`}
          className="hover:text-primary"
        >
          {bank?.origin_type === 'nacional' ? 'Bancos Nacionales' : 'Bancos Importados'}
        </Link>
        <span aria-hidden="true">&gt;</span>
        <span className="text-on-surface font-medium">{bank?.name || '...'}</span>
      </nav>

      {/* Bank Header Card */}
      {bank && (
        <section
          aria-label={`Información del banco ${bank.name}`}
          className="bg-surface-card rounded-lg border border-outline-subtle p-6 lg:p-8 shadow-botanical flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        >
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span className="font-display text-headline-md tracking-tight">{bankAbbr}</span>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-headline text-headline-lg text-on-surface">{bank.name}</h1>
                <span className="px-3 py-1 rounded-full bg-surface-sage text-on-surface text-label-md font-label">
                  {bank.country}
                </span>
                {bank.inase_registered && (
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-label-md font-label"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      verified
                    </span>
                    Genéticas Registradas INASE
                  </span>
                )}
              </div>
              <p className="text-body-md text-on-surface-muted max-w-2xl text-pretty">
                {bank.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 shrink-0 bg-surface-sage rounded-md px-5 py-3 tabular-nums">
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-primary">
                {bank.product_count ?? products.length}
              </span>
              <span className="text-body-sm text-on-surface-muted">Genéticas</span>
            </div>
            <div className="w-px h-8 bg-outline-subtle" />
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-primary">20% OFF</span>
              <span className="text-body-sm text-on-surface-muted">Transferencia</span>
            </div>
          </div>
        </section>
      )}

      {/* Horizontal Pill Filter Bar */}
      <section
        aria-label="Filtros de catálogo"
        className="bg-surface-card rounded-lg border border-outline-subtle p-4 flex flex-wrap items-center gap-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-md text-on-surface-muted mr-1">Tipo:</span>
          {[
            { value: '', label: 'Todas' },
            { value: 'fotoperiodica', label: 'Feminizadas' },
            { value: 'autofloreciente', label: 'Autoflorecientes' },
            { value: 'fast', label: 'Fast Version' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={seedType === opt.value}
              onClick={() => setSeedType(opt.value)}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
                seedType === opt.value
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-sage text-on-surface hover:bg-primary-container'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="hidden lg:block w-px h-6 bg-outline-subtle" />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-md text-on-surface-muted mr-1">THC:</span>
          {[
            { value: 'high', label: '+25% Alto' },
            { value: 'mid', label: '20-25%' },
            { value: 'cbd', label: 'CBD' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={thcFilter === opt.value}
              onClick={() => setThcFilter((cur) => (cur === opt.value ? '' : opt.value))}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
                thcFilter === opt.value
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-sage text-on-surface hover:bg-primary-container'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="hidden lg:block w-px h-6 bg-outline-subtle" />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-md text-on-surface-muted mr-1">Floración:</span>
          {[
            { value: 'fast', label: '< 8 semanas' },
            { value: 'standard', label: '8-10 semanas' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={flowerFilter === opt.value}
              onClick={() => setFlowerFilter((cur) => (cur === opt.value ? '' : opt.value))}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
                flowerFilter === opt.value
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-sage text-on-surface hover:bg-primary-container'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-96 rounded-lg bg-surface-card border border-outline-subtle animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-surface-card rounded-lg border border-outline-subtle p-12 text-center">
          <p className="font-headline text-title-md text-on-surface mb-1">
            No encontramos genéticas con esos filtros
          </p>
          <p className="text-body-md text-on-surface-muted mb-4">
            Probá limpiando los filtros de tipo, THC o floración.
          </p>
          <button
            type="button"
            onClick={() => {
              setSeedType('');
              setThcFilter('');
              setFlowerFilter('');
            }}
            className="bg-primary text-on-primary px-4 py-2 rounded font-label text-label-lg"
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <section
          aria-label={`Listado de genéticas ${bank?.name || ''}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch"
        >
          {products.map((prod) => (
            <ProductCard key={prod.id} product={prod} variant="catalog" />
          ))}
        </section>
      )}
    </main>
  );
}
