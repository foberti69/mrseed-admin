import React, { useEffect, useRef, useState } from 'react';
import { api, FALLBACK_IMG, formatARS } from '../api';
import { useCart } from '../context/CartContext';
import type { CreatedOrder } from '../types';

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQty, removeItem, clearCart, subtotalList, subtotalCash } =
    useCart();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<'transferencia' | 'tarjeta'>('transferencia');
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    shipping_address: '',
    city: '',
    province: 'Buenos Aires',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (isOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [isOpen]);

  // Fallback light-dismiss when native closedby="any" is unsupported
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const onClose = () => {
      closeCart();
      if (step === 'success') {
        setStep('cart');
        setCreatedOrder(null);
      }
    };
    dlg.addEventListener('close', onClose);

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
        dlg.removeEventListener('close', onClose);
        dlg.removeEventListener('pointerdown', onDown);
        dlg.removeEventListener('pointerup', onUp);
      };
    }
    return () => dlg.removeEventListener('close', onClose);
  }, [closeCart, step]);

  const totalToPay = paymentMethod === 'transferencia' ? subtotalCash : subtotalList;
  const savings = subtotalList - subtotalCash;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        ...form,
        payment_method: paymentMethod,
        items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
      });
      setCreatedOrder(order);
      clearCart();
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo confirmar el pedido');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="cart-dialog-title"
      className="m-0 ml-auto h-full max-h-none w-full max-w-md bg-surface-card text-on-surface p-0 shadow-elevated border-l border-outline-subtle open:flex open:flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-outline-subtle bg-surface-card">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
            shopping_bag
          </span>
          <h1 id="cart-dialog-title" className="font-headline text-headline-sm text-on-surface">
            {step === 'cart' && 'Tu Carrito'}
            {step === 'checkout' && 'Finalizar Pedido'}
            {step === 'success' && 'Pedido Confirmado'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Cerrar carrito"
          className="w-9 h-9 rounded bg-surface-sage hover:bg-primary-container flex items-center justify-center text-on-surface"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {step === 'success' && createdOrder ? (
          <div className="flex flex-col items-center text-center gap-4 py-6">
            <div className="w-14 h-14 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">
              ¡Gracias, {createdOrder.customer_name}!
            </h2>
            <p className="text-body-md text-on-surface-muted">
              Registramos tu pedido <strong className="text-on-surface">{createdOrder.order_number}</strong>.
              Te enviamos los detalles a {createdOrder.customer_email}.
            </p>
            <div className="w-full bg-surface-sage rounded-md p-4 text-left flex flex-col gap-2 tabular-nums">
              <div className="flex justify-between text-body-md">
                <span className="text-on-surface-muted">Medio de pago</span>
                <span className="font-label text-on-surface capitalize">
                  {createdOrder.payment_method === 'transferencia'
                    ? 'Transferencia (20% OFF)'
                    : 'Tarjeta / Lista'}
                </span>
              </div>
              <div className="flex justify-between text-title-md font-headline text-primary pt-2 border-t border-outline-subtle">
                <span>Total a abonar</span>
                <span>{formatARS(createdOrder.total_paid)} ARS</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep('cart');
                setCreatedOrder(null);
                dialogRef.current?.close();
              }}
              className="mt-2 w-full bg-primary text-on-primary py-3 rounded font-label text-label-lg hover:bg-primary-hover"
            >
              Seguir explorando
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center gap-3 py-16">
            <span className="material-symbols-outlined text-[44px] text-outline" aria-hidden="true">
              local_florist
            </span>
            <p className="font-headline text-title-md text-on-surface">Tu carrito está vacío</p>
            <p className="text-body-md text-on-surface-muted max-w-xs">
              Explorá nuestros bancos registrados en INASE, sustratos y fertilizantes para comenzar.
            </p>
          </div>
        ) : step === 'cart' ? (
          <div className="flex flex-col gap-4">
            {items.map((item) => (
              <article
                key={item.variantId}
                className="flex gap-3.5 bg-surface-sage/60 border border-outline-subtle rounded-md p-3"
              >
                <img
                  src={item.imageUrl || FALLBACK_IMG}
                  alt={item.productName}
                  width={68}
                  height={68}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMG;
                  }}
                  className="w-16 h-16 rounded object-cover shrink-0 bg-surface-sage"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-headline text-title-md text-on-surface truncate">
                      {item.productName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label={`Quitar ${item.productName}`}
                      className="text-on-surface-muted hover:text-error"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                  <p className="text-body-sm text-on-surface-muted">
                    {item.brand} · {item.presentation}
                  </p>
                  <div className="flex items-center justify-between mt-1.5 tabular-nums">
                    <div className="inline-flex items-center border border-outline-subtle rounded bg-surface-card">
                      <button
                        type="button"
                        aria-label="Restar unidad"
                        onClick={() => updateQty(item.variantId, item.quantity - 1)}
                        className="px-2.5 py-0.5 text-on-surface hover:bg-surface-sage"
                      >
                        −
                      </button>
                      <span className="px-2.5 text-label-md">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Sumar unidad"
                        onClick={() => updateQty(item.variantId, item.quantity + 1)}
                        className="px-2.5 py-0.5 text-on-surface hover:bg-surface-sage"
                      >
                        +
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="font-headline text-label-lg text-primary">
                        {formatARS(
                          (paymentMethod === 'transferencia' ? item.priceCash : item.priceList) *
                            item.quantity
                        )}
                      </p>
                      {paymentMethod === 'transferencia' && (
                        <p className="text-body-sm text-on-surface-muted line-through">
                          {formatARS(item.priceList * item.quantity)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <form id="mrseed-checkout-form" onSubmit={handleCheckout} className="flex flex-col gap-4">
            {error && (
              <div className="p-3 rounded bg-error/10 border border-error/30 text-error text-body-sm">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="co-name" className="block text-label-md text-on-surface mb-1">
                Nombre y Apellido
              </label>
              <input
                id="co-name"
                type="text"
                required
                autoComplete="name"
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="co-email" className="block text-label-md text-on-surface mb-1">
                  Email
                </label>
                <input
                  id="co-email"
                  type="email"
                  inputMode="email"
                  required
                  autoComplete="email"
                  value={form.customer_email}
                  onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="block text-label-md text-on-surface mb-1">
                  WhatsApp / Teléfono
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.customer_phone}
                  onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="co-addr" className="block text-label-md text-on-surface mb-1">
                Dirección de envío discreto
              </label>
              <input
                id="co-addr"
                type="text"
                required
                autoComplete="street-address"
                value={form.shipping_address}
                onChange={(e) => setForm({ ...form, shipping_address: e.target.value })}
                className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="co-city" className="block text-label-md text-on-surface mb-1">
                  Localidad
                </label>
                <input
                  id="co-city"
                  type="text"
                  required
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="co-prov" className="block text-label-md text-on-surface mb-1">
                  Provincia
                </label>
                <input
                  id="co-prov"
                  type="text"
                  required
                  autoComplete="address-level1"
                  value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="co-notes" className="block text-label-md text-on-surface mb-1">
                Notas (opcional)
              </label>
              <textarea
                id="co-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Horario de entrega, retiro en sucursal..."
                className="w-full rounded border border-outline-subtle bg-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none"
              />
            </div>
          </form>
        )}
      </div>

      {/* Footer Totals & Actions */}
      {items.length > 0 && step !== 'success' && (
        <div className="border-t border-outline-subtle bg-surface-card p-6 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Medio de pago">
            <button
              type="button"
              aria-pressed={paymentMethod === 'transferencia'}
              onClick={() => setPaymentMethod('transferencia')}
              className={`py-2 px-3 rounded text-label-md font-label transition-colors ${
                paymentMethod === 'transferencia'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-sage text-on-surface hover:bg-primary-container'
              }`}
            >
              Transferencia (-20%)
            </button>
            <button
              type="button"
              aria-pressed={paymentMethod === 'tarjeta'}
              onClick={() => setPaymentMethod('tarjeta')}
              className={`py-2 px-3 rounded text-label-md font-label transition-colors ${
                paymentMethod === 'tarjeta'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-sage text-on-surface hover:bg-primary-container'
              }`}
            >
              Tarjeta / Lista
            </button>
          </div>

          <div className="bg-surface-sage rounded-md p-3.5 flex flex-col gap-1 tabular-nums">
            <div className="flex justify-between text-body-sm text-on-surface-muted">
              <span>Subtotal Lista</span>
              <span>{formatARS(subtotalList)} ARS</span>
            </div>
            {paymentMethod === 'transferencia' && (
              <div className="flex justify-between text-body-sm text-on-tertiary-container">
                <span>Ahorro 20% OFF Transferencia</span>
                <span>−{formatARS(savings)} ARS</span>
              </div>
            )}
            <div className="flex justify-between font-headline text-headline-sm text-primary pt-1.5 border-t border-outline-subtle">
              <span>Total</span>
              <span>{formatARS(totalToPay)} ARS</span>
            </div>
          </div>

          {step === 'cart' ? (
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full bg-primary text-on-primary py-3 rounded font-label text-label-lg hover:bg-primary-hover transition-colors"
            >
              Continuar al Envío
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="px-4 py-3 rounded border border-outline-subtle bg-surface-card text-on-surface font-label text-label-lg hover:bg-surface-sage"
              >
                Volver
              </button>
              <button
                type="submit"
                form="mrseed-checkout-form"
                disabled={submitting}
                className="flex-1 bg-primary text-on-primary py-3 rounded font-label text-label-lg hover:bg-primary-hover disabled:opacity-60"
              >
                {submitting ? 'Confirmando...' : 'Confirmar Pedido'}
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
