import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ToastMessage } from './types/referral';
import { useSiteAppearance } from './hooks/useSiteAppearance';
import { HomePage } from './pages/HomePage';
import { AdminPage } from './pages/AdminPage';
import { BackgroundSlideshow } from './components/BackgroundSlideshow';
import { ToastContainer } from './components/Toast';

export default function App() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const { settings, backgroundImages, refreshAppearance } = useSiteAppearance();

  const addToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen relative bg-[#0D0B16] text-white">
        <BackgroundSlideshow settings={settings} images={backgroundImages} />
        <div className="relative z-10 min-h-screen flex flex-col">
          <Routes>
            <Route
              path="/"
              element={
                <HomePage settings={settings} onToast={addToast} />
              }
            />
            <Route
              path="/admin"
              element={
                <AdminPage
                  settings={settings}
                  backgroundImages={backgroundImages}
                  onRefreshAppearance={refreshAppearance}
                  onToast={addToast}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </BrowserRouter>
  );
}
