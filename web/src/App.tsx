import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { CartProvider } from './context/CartContext';
import { BankCatalogPage } from './pages/BankCatalogPage';
import { CatalogPage } from './pages/CatalogPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-surface text-on-surface">
          <Header />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/banco/:slug" element={<BankCatalogPage />} />
            <Route path="/catalogo" element={<CatalogPage />} />
            <Route path="/categoria/:category" element={<CatalogPage />} />
            <Route path="/producto/:slug" element={<ProductDetailPage />} />
          </Routes>
          <Footer />
          <CartDrawer />
        </div>
      </BrowserRouter>
    </CartProvider>
  );
}
