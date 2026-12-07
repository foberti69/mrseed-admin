import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FALLBACK_IMG, formatARS, seedTypeShort } from '../api';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  variant?: 'home' | 'catalog';
}

export function ProductCard({ product, variant = 'catalog' }: ProductCardProps) {
  const defaultIdx = Math.max(
    0,
    product.variants.findIndex((v) => v.presentation.includes('x4'))
  );
  const [selectedIdx, setSelectedIdx] = useState(
    defaultIdx >= 0 && defaultIdx < product.variants.length ? defaultIdx : 0
  );

  const activeVariant = product.variants[selectedIdx] || product.variants[0];
  const ts = product.tech_sheet;

  return (
    <article className="bg-surface-card rounded-lg border border-outline-subtle p-5 shadow-botanical hover:shadow-elevated transition-shadow duration-surface-enter flex flex-col justify-between gap-4 h-full">
      <div className="flex flex-col gap-3">
        <Link to={`/producto/${product.slug}`} className="block overflow-hidden rounded-md bg-surface-sage">
          <img
            src={product.main_image_url || FALLBACK_IMG}
            alt={product.name}
            width={400}
            height={300}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMG;
            }}
            className="w-full h-48 object-cover hover:scale-[1.02] transition-transform duration-surface-enter"
          />
        </Link>

        {variant === 'home' ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-primary bg-surface-sage px-2.5 py-1 rounded-full truncate">
              {product.bank_name || product.brand}
            </span>
            <span className="text-label-md text-on-secondary-container bg-secondary-container px-2.5 py-1 rounded-full shrink-0">
              {ts ? seedTypeShort(ts.seed_type) : product.subcategory}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-label-sm font-label">
              {ts ? seedTypeShort(ts.seed_type) : product.subcategory}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-label-sm font-label">
              20% OFF Transferencia
            </span>
          </div>
        )}

        <Link to={`/producto/${product.slug}`} className="hover:text-primary transition-colors">
          <h3 className="font-headline text-headline-sm text-on-surface">{product.name}</h3>
        </Link>

        {ts && variant === 'catalog' && (
          <div className="grid grid-cols-3 gap-1.5 bg-surface-sage rounded-md p-2.5 text-center tabular-nums">
            <div className="flex flex-col items-center gap-0.5">
              <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">
                science
              </span>
              <span className="text-label-sm text-on-surface font-label">THC {ts.thc_max}%</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">
                schedule
              </span>
              <span className="text-label-sm text-on-surface font-label truncate max-w-full">
                {ts.flowering_weeks.replace('semanas', 'sem').replace('ciclo completo', '')}
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">
                eco
              </span>
              <span className="text-label-sm text-on-surface font-label truncate max-w-full">
                {ts.yield_indoor}
              </span>
            </div>
          </div>
        )}

        {ts && variant === 'home' && (
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2.5 py-1 rounded-full bg-surface-sage text-on-surface text-label-sm tabular-nums">
              THC {ts.thc_max}%
            </span>
            <span className="px-2.5 py-1 rounded-full bg-surface-sage text-on-surface text-label-sm tabular-nums">
              {ts.flowering_weeks.replace('semanas', 'sem').replace('ciclo completo', '')}
            </span>
          </div>
        )}

        {!ts && (
          <p className="text-body-sm text-on-surface-muted line-clamp-2">{product.short_description}</p>
        )}

        {/* Pack Selector Pills */}
        {variant === 'catalog' && product.variants.length > 1 && (
          <div
            className="flex items-center gap-1.5"
            role="group"
            aria-label={`Presentaciones de ${product.name}`}
          >
            {product.variants.slice(0, 3).map((v, idx) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={selectedIdx === idx}
                onClick={() => setSelectedIdx(idx)}
                className={`flex-1 py-1 px-1.5 rounded-full text-label-md font-label transition-colors duration-state-change ${
                  selectedIdx === idx
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-sage text-on-surface hover:bg-primary-container'
                }`}
              >
                {v.presentation.replace('Blíster ', '').replace('Bolsa ', '').replace('Botella ', '')}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pricing & CTA */}
      <div className="flex flex-col gap-3 pt-3 border-t border-outline-subtle">
        {activeVariant && (
          <div className="flex flex-col gap-0.5 tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-headline text-headline-sm text-primary">
                  {formatARS(activeVariant.price_cash)}
                </span>
                {variant === 'home' && (
                  <span className="px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-label-sm font-label">
                    20% OFF
                  </span>
                )}
              </div>
              <span className="text-body-sm text-on-surface-muted truncate">
                {activeVariant.presentation}
              </span>
            </div>
            <span className="text-body-sm text-on-surface-muted line-through">
              Lista {formatARS(activeVariant.price_list)} ARS
            </span>
          </div>
        )}

        <Link
          to={`/producto/${product.slug}`}
          className="w-full inline-flex items-center justify-center bg-primary text-on-primary px-4 py-2.5 rounded font-label text-label-lg hover:bg-primary-hover transition-colors duration-state-change"
        >
          Ver Ficha Técnica
        </Link>
      </div>
    </article>
  );
}
