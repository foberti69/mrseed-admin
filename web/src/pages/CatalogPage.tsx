import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ProductCard } from '../components/ProductCard';
import type { Product } from '../types';

const CATEGORY_META: Record<string, { title: string; subtitle: string }> = {
  semillas: {
    title: 'Semillas Certificadas',
    subtitle: 'Genéticas nacionales e importadas con trazabilidad INASE y germinación garantizada.',
  },
  sustratos: {
    title: 'Sustratos y Tierras',
    subtitle: 'Mezclas aireadas de turba Sphagnum, perlita volcánica y humus para drenaje óptimo.',
  },
  fertilizantes: {
    title: 'Fertilizantes y Nutrición',
    subtitle: 'Líneas orgánicas y minerales para enraizamiento, vegetativo y floración.',
  },
  accesorios: {
    title: 'Accesorios e Indoor',
    subtitle: 'Macetas geotextiles, iluminación LED Full Spectrum y equipamiento técnico.',
  },
};

export function CatalogPage() {
  const { category: paramCategory } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = paramCategory || searchParams.get('category') || '';
  const originType = searchParams.get('origin_type') || '';
  const q = searchParams.get('q') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getProducts({
        category: activeCategory,
        origin_type: originType,
        q,
      })
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [activeCategory, originType, q]);

  const meta = CATEGORY_META[activeCategory] || {
    title: q ? `Resultados para "${q}"` : 'Catálogo Completo MrSeed',
    subtitle: 'Explorá semillas, sustratos, fertilizantes y accesorios con 20% OFF por transferencia.',
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-8">
      <nav aria-label="Ruta de navegación" className="flex items-center gap-2 text-body-sm text-on-surface-muted">
        <Link to="/" className="hover:text-primary">
          Inicio
        </Link>
        <span aria-hidden="true">&gt;</span>
        <span className="text-on-surface font-medium">{meta.title}</span>
      </nav>

      <section className="bg-surface-card rounded-lg border border-outline-subtle p-6 lg:p-8 shadow-botanical flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-lg text-on-surface">{meta.title}</h1>
          <p className="text-body-md text-on-surface-muted max-w-2xl">{meta.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { key: '', label: 'Todo' },
            { key: 'semillas', label: 'Semillas' },
            { key: 'sustratos', label: 'Sustratos' },
            { key: 'fertilizantes', label: 'Fertilizantes' },
            { key: 'accesorios', label: 'Accesorios' },
          ].map((tab) => (
            <Link
              key={tab.key}
              to={tab.key ? `/categoria/${tab.key}` : '/catalogo'}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
                activeCategory === tab.key
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-sage text-on-surface hover:bg-primary-container'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </section>

      {originType && (
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-label-md font-label">
            Origen: {originType === 'nacional' ? 'Bancos Nacionales' : 'Bancos Importados'}
          </span>
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('origin_type');
              setSearchParams(next);
            }}
            className="text-label-md text-primary hover:underline"
          >
            Quitar filtro
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-96 rounded-lg bg-surface-card border border-outline-subtle animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-surface-card rounded-lg border border-outline-subtle p-12 text-center">
          <p className="font-headline text-title-md text-on-surface mb-2">
            No se encontraron productos
          </p>
          <Link to="/catalogo" className="text-label-lg text-primary hover:underline">
            Ver catálogo completo
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {products.map((prod) => (
            <ProductCard key={prod.id} product={prod} variant="catalog" />
          ))}
        </section>
      )}
    </main>
  );
}
