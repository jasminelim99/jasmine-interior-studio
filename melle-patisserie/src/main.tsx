import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600-italic.css';
import '@fontsource-variable/jost';
import './styles.css';
import { Layout } from './components/Layout';
import { CartProvider } from './lib/cart';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { NotFound } from './pages/NotFound';
import { OrderConfirmation } from './pages/OrderConfirmation';
import { ProductDetail } from './pages/ProductDetail';
import { TrackOrder } from './pages/TrackOrder';
import { AdminApp } from './pages/admin/AdminApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="menu" element={<Menu />} />
            <Route path="menu/:slug" element={<ProductDetail />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order/:orderNumber" element={<OrderConfirmation />} />
            <Route path="track" element={<TrackOrder />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin" element={<AdminApp />} />
        </Routes>
      </CartProvider>
    </BrowserRouter>
  </StrictMode>,
);
