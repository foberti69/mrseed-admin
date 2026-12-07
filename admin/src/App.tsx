import React, { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi, formatARS, getToken, setToken } from './api';
import { BankModal } from './components/BankModal';
import { ProductModal } from './components/ProductModal';
import type { AdminStats, Bank, LowStockVariant, Order, Product, StorageItem } from './types';

type Tab = 'dashboard' | 'banks' | 'products' | 'inventory' | 'orders' | 'storage';

const STATUS_BADGE: Record<Order['status'], string> = {
  pendiente: 'bg-warning/20 text-on-surface',
  confirmado: 'bg-secondary-container text-on-secondary-container',
  enviado: 'bg-primary-container text-primary',
  entregado: 'bg-primary text-on-primary',
  cancelado: 'bg-error/15 text-error',
};

export default function App() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [email, setEmail] = useState('admin@mrseed.com.ar');
  const [password, setPassword] = useState('mrseed2026');
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<LowStockVariant[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [storageItems, setStorageItems] = useState<StorageItem[]>([]);
  const [storageConfigured, setStorageConfigured] = useState(true);
  const [storageBucket, setStorageBucket] = useState('mrseed-media');
  const [storageFolder, setStorageFolder] = useState<'all' | 'products' | 'banks'>('all');
  const [uploadFolder, setUploadFolder] = useState<'products' | 'banks'>('products');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const storageFileRef = useRef<HTMLInputElement>(null);
  const [prodFilterCat, setProdFilterCat] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [toast, setToast] = useState('');

  // Modals
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<Bank | null>(null);
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Inline inventory drafts
  const [invDrafts, setInvDrafts] = useState<Record<number, { price_list: number; stock: number }>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [st, bks, prods, vars, ords, stor] = await Promise.all([
        adminApi.getStats(),
        adminApi.listBanks(),
        adminApi.listProducts({ category: prodFilterCat, q: prodSearch }),
        adminApi.listVariants(),
        adminApi.listOrders(),
        adminApi.listStorage(storageFolder).catch(() => ({
          configured: false,
          bucket: 'mrseed-media',
          items: [] as StorageItem[],
        })),
      ]);
      setStats(st);
      setBanks(bks);
      setProducts(prods);
      setVariants(vars);
      setOrders(ords);
      setStorageConfigured(stor.configured);
      setStorageBucket(stor.bucket);
      setStorageItems(stor.items || []);
    } catch (err) {
      if (!getToken()) setAuthed(false);
      else showToast(err instanceof Error ? err.message : 'Error cargando datos');
    }
  }, [prodFilterCat, prodSearch, storageFolder]);

  useEffect(() => {
    if (authed) void loadAll();
  }, [authed, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginErr('');
    try {
      await adminApi.login(email, password);
      setAuthed(true);
    } catch (err) {
      setLoginErr(err instanceof Error ? err.message : 'Error de autenticación');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    setAuthed(false);
  };

  if (!authed) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-surface-card rounded-lg border border-outline-subtle p-8 shadow-elevated flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                spa
              </span>
            </span>
            <div>
              <h1 className="font-headline text-xl font-bold text-on-surface">MrSeed Admin</h1>
              <p className="text-xs text-on-surface-muted">Gestión de Catálogo, Stock &amp; Pedidos</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {loginErr && (
              <div className="p-3 rounded bg-error/10 border border-error/30 text-error text-sm">
                {loginErr}
              </div>
            )}
            <div>
              <label htmlFor="adm-email" className="block text-xs font-semibold text-on-surface-muted mb-1">
                Email Administrador
              </label>
              <input
                id="adm-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-outline-subtle bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="block text-xs font-semibold text-on-surface-muted mb-1">
                Contraseña
              </label>
              <input
                id="adm-pass"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded border border-outline-subtle bg-surface px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full bg-primary text-on-primary py-2.5 rounded font-semibold text-sm hover:bg-primary-hover disabled:opacity-60"
            >
              {loggingIn ? 'Ingresando...' : 'Ingresar al Panel'}
            </button>
          </form>

          <p className="text-xs text-on-surface-muted text-center">
            Dev default: <code>admin@mrseed.com.ar</code> / <code>mrseed2026</code>
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-surface-card border-b lg:border-b-0 lg:border-r border-outline-subtle flex flex-col shrink-0">
        <div className="p-5 border-b border-outline-subtle flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                spa
              </span>
            </span>
            <div>
              <span className="font-headline font-bold text-base block leading-tight">MrSeed</span>
              <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
                Admin Panel
              </span>
            </div>
          </div>
          <a
            href={
              import.meta.env.VITE_WEB_URL
                ? import.meta.env.VITE_WEB_URL.startsWith('http')
                  ? import.meta.env.VITE_WEB_URL
                  : `https://${import.meta.env.VITE_WEB_URL}`
                : 'http://localhost:5173'
            }
            target="_blank"
            rel="noreferrer"
            title="Abrir Tienda Web"
            className="w-8 h-8 rounded bg-surface-sage hover:bg-primary-container flex items-center justify-center text-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              storefront
            </span>
          </a>
        </div>

        <nav aria-label="Menú administrador" className="p-3 flex lg:flex-col gap-1 overflow-x-auto flex-1">
          {[
            { id: 'dashboard' as Tab, label: 'Dashboard', icon: 'dashboard' },
            { id: 'banks' as Tab, label: 'Bancos', icon: 'account_balance' },
            { id: 'products' as Tab, label: 'Productos & Fichas', icon: 'psychiatry' },
            { id: 'inventory' as Tab, label: 'Stock & Precios', icon: 'inventory_2' },
            { id: 'orders' as Tab, label: 'Pedidos', icon: 'receipt_long' },
            { id: 'storage' as Tab, label: 'Storage', icon: 'perm_media' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface hover:bg-surface-sage'
              }`}
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
              {item.id === 'orders' && stats && stats.pending_orders > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full bg-tertiary text-on-primary text-[11px] tabular-nums">
                  {stats.pending_orders}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-outline-subtle hidden lg:flex items-center justify-between">
          <span className="text-xs text-on-surface-muted truncate">admin@mrseed.com.ar</span>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-semibold text-error hover:underline"
          >
            Salir
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-primary text-on-primary px-4 py-2.5 rounded-md shadow-elevated text-sm font-semibold"
          >
            {toast}
          </div>
        )}

        {/* DASHBOARD */}
        {tab === 'dashboard' && stats && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-headline text-2xl font-bold text-on-surface">Resumen Operativo</h1>
                <p className="text-sm text-on-surface-muted">
                  Estado en tiempo real del catálogo MrSeed y pedidos recibidos.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={async () => {
                    setSeeding(true);
                    try {
                      const res = await adminApi.seedCatalog();
                      showToast(
                        `Catálogo AR listo (+${res.added.banks} bancos, +${res.added.products} productos, +${res.added.variants} variantes)`
                      );
                      void loadAll();
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Error poblando catálogo');
                    } finally {
                      setSeeding(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded border border-primary/30 bg-secondary-container text-on-secondary-container text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                >
                  {seeding ? 'Cargando...' : 'Poblar Catálogo AR'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBank(null);
                    setBankModalOpen(true);
                  }}
                  className="px-4 py-2 rounded border border-outline-subtle bg-surface-card text-sm font-semibold hover:bg-surface-sage"
                >
                  + Nuevo Banco
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProdModalOpen(true);
                  }}
                  className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
                >
                  + Nuevo Producto
                </button>
              </div>
            </div>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              {[
                {
                  label: 'Facturación Total',
                  value: `${formatARS(stats.total_revenue_ars)} ARS`,
                  sub: `${stats.total_orders} pedidos (${stats.pending_orders} pendientes)`,
                  icon: 'payments',
                  tone: 'text-primary',
                },
                {
                  label: 'Productos Activos',
                  value: String(stats.total_products),
                  sub: `${stats.total_seeds} semillas · ${stats.total_supplies} insumos`,
                  icon: 'psychiatry',
                  tone: 'text-primary',
                },
                {
                  label: 'Bancos Registrados',
                  value: `${stats.active_banks} / ${stats.total_banks}`,
                  sub: 'Nacionales e Importados',
                  icon: 'account_balance',
                  tone: 'text-secondary',
                },
                {
                  label: 'Alertas Stock Bajo',
                  value: String(stats.low_stock_count),
                  sub: 'Variantes con ≤ 5 unidades',
                  icon: 'warning',
                  tone: stats.low_stock_count > 0 ? 'text-tertiary' : 'text-primary',
                },
              ].map((kpi) => (
                <article
                  key={kpi.label}
                  className="bg-surface-card rounded-lg border border-outline-subtle p-5 shadow-botanical flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-on-surface-muted">
                    <span className="text-xs font-semibold uppercase tracking-wide">{kpi.label}</span>
                    <span className={`material-symbols-outlined text-[20px] ${kpi.tone}`} aria-hidden="true">
                      {kpi.icon}
                    </span>
                  </div>
                  <p className={`font-headline text-2xl font-bold ${kpi.tone}`}>{kpi.value}</p>
                  <p className="text-xs text-on-surface-muted">{kpi.sub}</p>
                </article>
              ))}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="bg-surface-card rounded-lg border border-outline-subtle p-5 shadow-botanical flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-base font-bold">Stock Bajo (≤ 5 unidades)</h2>
                  <button
                    type="button"
                    onClick={() => setTab('inventory')}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Gestionar stock
                  </button>
                </div>
                <div className="divide-y divide-outline-subtle">
                  {variants
                    .filter((v) => v.stock <= 5)
                    .slice(0, 6)
                    .map((v) => (
                      <div key={v.variant_id} className="py-2.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-semibold text-on-surface">{v.product_name}</p>
                          <p className="text-xs text-on-surface-muted">
                            {v.presentation} · {v.sku}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-xs font-bold tabular-nums">
                          {v.stock} u.
                        </span>
                      </div>
                    ))}
                </div>
              </section>

              <section className="bg-surface-card rounded-lg border border-outline-subtle p-5 shadow-botanical flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-base font-bold">Últimos Pedidos</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Ver todos
                  </button>
                </div>
                <div className="divide-y divide-outline-subtle">
                  {orders.slice(0, 5).map((o) => (
                    <div key={o.id} className="py-2.5 flex items-center justify-between text-sm">
                      <div>
                        <p className="font-semibold text-on-surface">
                          {o.order_number} · {o.customer_name}
                        </p>
                        <p className="text-xs text-on-surface-muted">
                          {o.city}, {o.province} · {o.payment_method}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-primary">{formatARS(o.total_paid)}</p>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${STATUS_BADGE[o.status]}`}
                        >
                          {o.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}

        {/* BANKS */}
        {tab === 'banks' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-headline text-2xl font-bold">Bancos de Semillas</h1>
                <p className="text-sm text-on-surface-muted">
                  Alimentan directamente los Mega-Menús de Bancos Nacionales e Importados.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingBank(null);
                  setBankModalOpen(true);
                }}
                className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
              >
                + Nuevo Banco
              </button>
            </div>

            <div className="bg-surface-card rounded-lg border border-outline-subtle shadow-botanical overflow-hidden">
              <div tabIndex={0} role="region" aria-labelledby="banks-caption" className="table-wrapper">
                <table className="admin-table text-sm">
                  <caption id="banks-caption" className="sr-only">
                    Listado de bancos de semillas registrados
                  </caption>
                  <thead>
                    <tr className="text-left text-xs font-semibold text-on-surface-muted uppercase">
                      <th className="px-4 py-3">Banco</th>
                      <th className="px-4 py-3">Origen</th>
                      <th className="px-4 py-3">País</th>
                      <th className="px-4 py-3">INASE</th>
                      <th className="px-4 py-3">Genéticas</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle">
                    {banks.map((b) => (
                      <tr key={b.id} className="hover:bg-surface-sage/40">
                        <th scope="row" className="px-4 py-3 text-left font-semibold text-on-surface">
                          {b.name}
                          <span className="block text-xs font-normal text-on-surface-muted">{b.slug}</span>
                        </th>
                        <td data-label="Origen" className="px-4 py-3 capitalize">
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-sage text-xs font-semibold">
                            {b.origin_type}
                          </span>
                        </td>
                        <td data-label="País" className="px-4 py-3 text-on-surface-muted">
                          {b.country}
                        </td>
                        <td data-label="INASE" className="px-4 py-3">
                          {b.inase_registered ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold">
                              Verificado
                            </span>
                          ) : (
                            <span className="text-xs text-on-surface-muted">No</span>
                          )}
                        </td>
                        <td data-label="Genéticas" className="px-4 py-3 tabular-nums font-semibold">
                          {b.product_count ?? 0}
                        </td>
                        <td data-label="Estado" className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              b.is_active
                                ? 'bg-secondary-container text-on-secondary-container'
                                : 'bg-surface-sage text-on-surface-muted'
                            }`}
                          >
                            {b.is_active ? 'Activo' : 'Oculto'}
                          </span>
                        </td>
                        <td data-label="Acciones" className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBank(b);
                              setBankModalOpen(true);
                            }}
                            className="text-primary font-semibold hover:underline mr-3"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`¿Eliminar el banco "${b.name}"?`)) return;
                              await adminApi.deleteBank(b.id);
                              showToast('Banco eliminado');
                              void loadAll();
                            }}
                            className="text-error font-semibold hover:underline"
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-headline text-2xl font-bold">Productos &amp; Fichas Técnicas</h1>
                <p className="text-sm text-on-surface-muted">
                  Administrá semillas, sustratos, fertilizantes, accesorios y sus variantes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setProdModalOpen(true);
                }}
                className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
              >
                + Nuevo Producto
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 bg-surface-card p-3.5 rounded-lg border border-outline-subtle">
              <select
                aria-label="Filtrar por categoría"
                value={prodFilterCat}
                onChange={(e) => setProdFilterCat(e.target.value)}
                className="rounded border border-outline-subtle bg-surface px-3 py-2 text-sm"
              >
                <option value="">Todas las categorías</option>
                <option value="semillas">Semillas</option>
                <option value="sustratos">Sustratos</option>
                <option value="fertilizantes">Fertilizantes</option>
                <option value="accesorios">Accesorios</option>
              </select>
              <input
                type="search"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Buscar por nombre, banco o linaje..."
                className="flex-1 min-w-[220px] rounded border border-outline-subtle bg-surface px-3 py-2 text-sm"
              />
            </div>

            <div className="bg-surface-card rounded-lg border border-outline-subtle shadow-botanical overflow-hidden">
              <div tabIndex={0} role="region" aria-labelledby="products-caption" className="table-wrapper">
                <table className="admin-table text-sm">
                  <caption id="products-caption" className="sr-only">
                    Catálogo de productos MrSeed
                  </caption>
                  <thead>
                    <tr className="text-left text-xs font-semibold text-on-surface-muted uppercase">
                      <th className="px-4 py-3">Producto</th>
                      <th className="px-4 py-3">Categoría</th>
                      <th className="px-4 py-3">Banco / Marca</th>
                      <th className="px-4 py-3">Variantes</th>
                      <th className="px-4 py-3">Desde (Transf.)</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle">
                    {products.map((p) => {
                      const firstVar = p.variants[0];
                      return (
                        <tr key={p.id} className="hover:bg-surface-sage/40">
                          <th scope="row" className="px-4 py-3 text-left font-semibold text-on-surface">
                            {p.name}
                            {p.is_featured && (
                              <span className="ml-2 px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container text-[10px] font-bold">
                                HOME
                              </span>
                            )}
                            <span className="block text-xs font-normal text-on-surface-muted">
                              {p.subcategory}
                            </span>
                          </th>
                          <td data-label="Categoría" className="px-4 py-3 capitalize">
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-sage text-xs font-semibold">
                              {p.category}
                            </span>
                          </td>
                          <td data-label="Banco / Marca" className="px-4 py-3 text-on-surface-muted">
                            {p.bank_name || p.brand}
                          </td>
                          <td data-label="Variantes" className="px-4 py-3 tabular-nums">
                            {p.variants.length} pres. ({p.variants.reduce((a, v) => a + v.stock, 0)} u.)
                          </td>
                          <td data-label="Desde" className="px-4 py-3 font-bold text-primary tabular-nums">
                            {firstVar ? `${formatARS(firstVar.price_cash)} ARS` : '—'}
                          </td>
                          <td data-label="Acciones" className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setProdModalOpen(true);
                              }}
                              className="text-primary font-semibold hover:underline mr-3"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm(`¿Eliminar "${p.name}"?`)) return;
                                await adminApi.deleteProduct(p.id);
                                showToast('Producto eliminado');
                                void loadAll();
                              }}
                              className="text-error font-semibold hover:underline"
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* INVENTORY */}
        {tab === 'inventory' && (
          <>
            <div>
              <h1 className="font-headline text-2xl font-bold">Control Rápido de Stock &amp; Precios</h1>
              <p className="text-sm text-on-surface-muted">
                Actualizá el precio de lista (calcula 20% OFF automático) y stock por presentación.
              </p>
            </div>

            <div className="bg-surface-card rounded-lg border border-outline-subtle shadow-botanical overflow-hidden">
              <div tabIndex={0} role="region" aria-labelledby="inv-caption" className="table-wrapper">
                <table className="admin-table text-sm">
                  <caption id="inv-caption" className="sr-only">
                    Inventario de variantes de productos
                  </caption>
                  <thead>
                    <tr className="text-left text-xs font-semibold text-on-surface-muted uppercase">
                      <th className="px-4 py-3">Producto</th>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Presentación</th>
                      <th className="px-4 py-3">Precio Lista ARS</th>
                      <th className="px-4 py-3">Transferencia (-20%)</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3 text-right">Guardar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle tabular-nums">
                    {variants.map((v) => {
                      const draft = invDrafts[v.variant_id] || {
                        price_list: v.price_list,
                        stock: v.stock,
                      };
                      const cashPreview = Math.round(draft.price_list * 0.8);
                      return (
                        <tr key={v.variant_id} className="hover:bg-surface-sage/40">
                          <th scope="row" className="px-4 py-3 text-left font-semibold text-on-surface">
                            {v.product_name}
                          </th>
                          <td data-label="SKU" className="px-4 py-3 font-mono text-xs text-on-surface-muted">
                            {v.sku}
                          </td>
                          <td data-label="Presentación" className="px-4 py-3">
                            {v.presentation}
                          </td>
                          <td data-label="Lista ARS" className="px-4 py-3">
                            <input
                              type="number"
                              value={draft.price_list}
                              onChange={(e) =>
                                setInvDrafts((prev) => ({
                                  ...prev,
                                  [v.variant_id]: { ...draft, price_list: Number(e.target.value) },
                                }))
                              }
                              className="w-28 rounded border border-outline-subtle bg-surface px-2 py-1 text-sm"
                            />
                          </td>
                          <td data-label="Transferencia" className="px-4 py-3 font-semibold text-primary">
                            {formatARS(cashPreview)}
                          </td>
                          <td data-label="Stock" className="px-4 py-3">
                            <input
                              type="number"
                              value={draft.stock}
                              onChange={(e) =>
                                setInvDrafts((prev) => ({
                                  ...prev,
                                  [v.variant_id]: { ...draft, stock: Number(e.target.value) },
                                }))
                              }
                              className={`w-20 rounded border px-2 py-1 text-sm ${
                                draft.stock <= 5
                                  ? 'border-tertiary bg-tertiary-container/40 font-bold'
                                  : 'border-outline-subtle bg-surface'
                              }`}
                            />
                          </td>
                          <td data-label="Guardar" className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                await adminApi.updateVariant(v.variant_id, {
                                  price_list: draft.price_list,
                                  price_cash: cashPreview,
                                  stock: draft.stock,
                                });
                                showToast(`Actualizado ${v.sku}`);
                                void loadAll();
                              }}
                              className="px-3 py-1 rounded bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                            >
                              Aplicar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <>
            <div>
              <h1 className="font-headline text-2xl font-bold">Pedidos de la Tienda</h1>
              <p className="text-sm text-on-surface-muted">
                Gestioná confirmaciones de transferencia, despacho discreto y entregas.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {orders.map((o) => (
                <article
                  key={o.id}
                  className="bg-surface-card rounded-lg border border-outline-subtle p-5 shadow-botanical flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-subtle pb-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-headline text-base font-bold text-on-surface">
                          {o.order_number}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[o.status]}`}
                        >
                          {o.status}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-sage text-xs font-semibold capitalize">
                          {o.payment_method === 'transferencia' ? 'Transferencia (-20%)' : 'Tarjeta'}
                        </span>
                      </div>
                      <p className="text-sm text-on-surface mt-1">
                        {o.customer_name} · {o.customer_email}{' '}
                        {o.customer_phone && `· ${o.customer_phone}`}
                      </p>
                      <p className="text-xs text-on-surface-muted">
                        Envío: {o.shipping_address}, {o.city}, {o.province}
                      </p>
                      {o.notes && (
                        <p className="text-xs text-on-surface-muted italic mt-0.5">Nota: {o.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 tabular-nums">
                      <span className="font-headline text-xl font-bold text-primary">
                        {formatARS(o.total_paid)} ARS
                      </span>
                      <select
                        aria-label={`Estado pedido ${o.order_number}`}
                        value={o.status}
                        onChange={async (e) => {
                          await adminApi.updateOrderStatus(o.id, e.target.value as Order['status']);
                          showToast(`Pedido ${o.order_number} actualizado`);
                          void loadAll();
                        }}
                        className="rounded border border-outline-subtle bg-surface px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="pendiente">Pendiente</option>
                        <option value="confirmado">Confirmado</option>
                        <option value="enviado">Enviado</option>
                        <option value="entregado">Entregado</option>
                        <option value="cancelado">Cancelado</option>
                      </select>
                    </div>
                  </div>

                  <ul className="divide-y divide-outline-subtle text-sm tabular-nums">
                    {o.items.map((it) => (
                      <li key={it.id} className="py-1.5 flex items-center justify-between">
                        <span>
                          <strong>{it.quantity}×</strong> {it.product_name}{' '}
                          <span className="text-on-surface-muted">({it.presentation})</span>
                        </span>
                        <span className="font-semibold">
                          {formatARS(it.unit_price * it.quantity)} ARS
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </>
        )}

        {/* STORAGE (SUPABASE STORAGE) */}
        {tab === 'storage' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-headline text-2xl font-bold">Supabase Storage (Imágenes)</h1>
                <p className="text-sm text-on-surface-muted">
                  Bucket público: <code>{storageBucket}</code> · Formatos: .jpg, .png, .webp, .gif, .avif
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Carpeta de destino para subir"
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value as 'products' | 'banks')}
                  className="rounded border border-outline-subtle bg-surface-card px-3 py-2 text-sm"
                >
                  <option value="products">Carpeta: products/</option>
                  <option value="banks">Carpeta: banks/</option>
                </select>
                <button
                  type="button"
                  disabled={uploadingFile || !storageConfigured}
                  onClick={() => storageFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    cloud_upload
                  </span>
                  {uploadingFile ? 'Subiendo...' : 'Subir imagen'}
                </button>
                <input
                  ref={storageFileRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,.avif,image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingFile(true);
                    try {
                      await adminApi.uploadStorage(file, uploadFolder);
                      showToast(`Imagen "${file.name}" subida a Supabase Storage`);
                      void loadAll();
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Error subiendo imagen');
                    } finally {
                      setUploadingFile(false);
                      if (storageFileRef.current) storageFileRef.current.value = '';
                    }
                  }}
                  className="hidden"
                />
              </div>
            </div>

            {!storageConfigured ? (
              <div className="bg-surface-card rounded-lg border border-tertiary/40 p-6 flex flex-col gap-2">
                <h2 className="font-headline text-base font-bold text-on-surface">
                  Configurá Supabase Storage en Render para activar subidas
                </h2>
                <p className="text-sm text-on-surface-muted">
                  En <strong>Render → mrseed-api → Environment</strong> agregá estas variables desde
                  tu proyecto de Supabase (<strong>Project Settings → API</strong>):
                </p>
                <ul className="text-xs font-mono bg-surface-sage rounded p-3 flex flex-col gap-1">
                  <li>SUPABASE_URL=https://tu-proyecto.supabase.co</li>
                  <li>SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...</li>
                  <li>SUPABASE_STORAGE_BUCKET=mrseed-media</li>
                </ul>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'all' as const, label: 'Todas' },
                    { id: 'products' as const, label: 'Productos' },
                    { id: 'banks' as const, label: 'Bancos' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStorageFolder(f.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                        storageFolder === f.id
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-card border border-outline-subtle text-on-surface hover:bg-surface-sage'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <span className="ml-auto text-xs text-on-surface-muted tabular-nums">
                    {storageItems.length} archivos
                  </span>
                </div>

                {storageItems.length === 0 ? (
                  <div className="bg-surface-card rounded-lg border border-outline-subtle p-12 text-center">
                    <span className="material-symbols-outlined text-[40px] text-outline mb-2" aria-hidden="true">
                      add_photo_alternate
                    </span>
                    <p className="font-headline text-base font-bold text-on-surface mb-1">
                      Todavía no hay imágenes en Storage
                    </p>
                    <p className="text-sm text-on-surface-muted mb-4">
                      Subí fotos de genéticas, blísters, sustratos o logos de bancos para usarlos en el catálogo.
                    </p>
                    <button
                      type="button"
                      onClick={() => storageFileRef.current?.click()}
                      className="px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold"
                    >
                      Subir primera imagen
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {storageItems.map((item) => (
                      <article
                        key={item.path}
                        className="bg-surface-card rounded-lg border border-outline-subtle overflow-hidden shadow-botanical flex flex-col"
                      >
                        <img
                          src={item.url}
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-40 object-cover bg-surface-sage"
                        />
                        <div className="p-3 flex flex-col gap-2 flex-1">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface truncate" title={item.name}>
                              {item.name}
                            </p>
                            <p className="text-[11px] text-on-surface-muted truncate">
                              {item.path} · {Math.max(1, Math.round(item.size / 1024))} KB
                            </p>
                          </div>
                          <div className="flex items-center gap-2 mt-auto pt-2 border-t border-outline-subtle">
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard.writeText(item.url);
                                showToast('URL copiada al portapapeles');
                              }}
                              className="flex-1 py-1.5 rounded bg-surface-sage hover:bg-primary-container text-primary text-xs font-semibold"
                            >
                              Copiar URL
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm(`¿Eliminar "${item.name}" de Supabase Storage?`)) return;
                                await adminApi.deleteStorage(item.path);
                                showToast('Imagen eliminada');
                                void loadAll();
                              }}
                              aria-label={`Eliminar ${item.name}`}
                              className="p-1.5 rounded text-error hover:bg-error/10"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                delete
                              </span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <BankModal
        open={bankModalOpen}
        bank={editingBank}
        onClose={() => setBankModalOpen(false)}
        onSave={async (data, id) => {
          if (id) {
            await adminApi.updateBank(id, data);
            showToast('Banco actualizado');
          } else {
            await adminApi.createBank(data);
            showToast('Banco creado');
          }
          void loadAll();
        }}
      />

      <ProductModal
        open={prodModalOpen}
        product={editingProduct}
        banks={banks}
        onClose={() => setProdModalOpen(false)}
        onSave={async (data, id) => {
          if (id) {
            await adminApi.updateProduct(id, data);
            showToast('Producto actualizado');
          } else {
            await adminApi.createProduct(data);
            showToast('Producto creado');
          }
          void loadAll();
        }}
      />
    </div>
  );
}
