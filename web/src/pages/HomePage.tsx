import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, FALLBACK_IMG } from '../api';
import { ProductCard } from '../components/ProductCard';
import type { Product } from '../types';

const HERO_IMG =
  'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1200&q=85';

const CATEGORIES = [
  {
    title: 'Semillas',
    subtitle: 'Bancos nacionales e importados',
    to: '/categoria/semillas',
    img: 'https://images.unsplash.com/photo-1603909223429-69bb7101f420?auto=format&fit=crop&w=700&q=80',
    alt: 'Blísters sellados de semillas certificadas',
  },
  {
    title: 'Sustratos y Tierras',
    subtitle: 'Mezclas aireadas 25L a 80L',
    to: '/categoria/sustratos',
    img: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=700&q=80',
    alt: 'Sustratos orgánicos con perlita para cultivo',
  },
  {
    title: 'Fertilizantes',
    subtitle: 'Enraizantes, vege y flora',
    to: '/categoria/fertilizantes',
    img: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=700&q=80',
    alt: 'Fertilizantes líquidos orgánicos y minerales',
  },
  {
    title: 'Accesorios',
    subtitle: 'Indoor, LEDs, carpas y medición',
    to: '/categoria/accesorios',
    img: 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=700&q=80',
    alt: 'Macetas geotextiles, iluminación LED e indoor',
  },
];

export function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getProducts({ category: 'semillas', featured: 'true' })
      .then(setFeatured)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col gap-12">
      {/* Hero Banner */}
      <section
        aria-label="Presentación MrSeed"
        className="bg-surface-card rounded-lg border border-outline-subtle overflow-hidden shadow-botanical grid grid-cols-1 lg:grid-cols-12 items-center"
      >
        <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                verified
              </span>
              Genéticas Certificadas INASE
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-sage text-on-surface font-label text-label-md">
              <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">
                local_shipping
              </span>
              Envío discreto a todo el país
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Laboratorio botánico y genéticas trazables para tu cultivo
          </h1>

          <p className="text-body-lg text-on-surface-muted max-w-prose text-pretty">
            Semillas nacionales e importadas con germinación garantizada, sustratos profesionales y
            nutrición mineral para indoor y exterior en Argentina.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/banco/bsf-seeds"
              className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3 rounded font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-primary-hover"
            >
              Explorar Genéticas
            </Link>
            <Link
              to="/catalogo"
              className="inline-flex items-center justify-center gap-2 bg-surface-card text-primary border border-outline-subtle px-6 py-3 rounded font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-surface-sage"
            >
              20% OFF Transferencia
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 h-full min-h-[320px] bg-surface-sage">
          <img
            src={HERO_IMG}
            alt="Laboratorio botánico MrSeed con plántulas y genéticas certificadas"
            width={800}
            height={520}
            fetchPriority="high"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMG;
            }}
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Four Visual Category Cards */}
      <section aria-labelledby="cat-heading" className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="cat-heading" className="font-headline text-headline-md text-on-surface">
            Categorías de Cultivo
          </h2>
          <Link to="/catalogo" className="text-label-lg text-primary hover:underline font-label">
            Ver todo el catálogo
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.to}
              to={cat.to}
              className="bg-surface-card rounded-lg border border-outline-subtle overflow-hidden shadow-botanical flex flex-col h-full hover:border-primary hover:shadow-elevated transition-all duration-state-change ease-state-change"
            >
              <img
                src={cat.img}
                alt={cat.alt}
                width={400}
                height={240}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMG;
                }}
                className="w-full h-44 object-cover bg-surface-sage"
              />
              <div className="p-5 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-headline text-title-md text-on-surface">{cat.title}</h3>
                  <p className="text-body-sm text-on-surface-muted">{cat.subtitle}</p>
                </div>
                <span className="material-symbols-outlined text-primary" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Seeds Grid */}
      <section aria-labelledby="featured-heading" className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 id="featured-heading" className="font-headline text-headline-md text-on-surface">
            Genéticas Destacadas
          </h2>
          <span className="text-body-md text-on-surface-muted">
            Precios con 20% OFF abonando por transferencia o efectivo
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-96 rounded-lg bg-surface-card border border-outline-subtle animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {featured.map((prod) => (
              <ProductCard key={prod.id} product={prod} variant="home" />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
