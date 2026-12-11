import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource-variable/jost';
import './styles.css';
import { Layout } from './components/Layout';
import { Loading } from './components/States';
import { CartProvider } from './lib/cart';
import { SiteProvider } from './lib/site';
import { About } from './pages/About';
import { Book } from './pages/Book';
import { BookingStatus } from './pages/BookingStatus';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { OrderStatus } from './pages/OrderStatus';
import { Products } from './pages/Products';
import { Treatments } from './pages/Treatments';

const AdminApp = lazy(() => import('./pages/admin/AdminApp'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <CartProvider>
          <Routes>
            <Route path="/admin/*" element={<Suspense fallback={<Loading />}><AdminApp /></Suspense>} />
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="treatments" element={<Treatments />} />
              <Route path="products" element={<Products />} />
              <Route path="about" element={<About />} />
              <Route path="contact" element={<Contact />} />
              <Route path="book" element={<Book />} />
              <Route path="booking/:ref" element={<BookingStatus />} />
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="order/:ref" element={<OrderStatus />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </CartProvider>
      </SiteProvider>
    </BrowserRouter>
  </StrictMode>,
);
