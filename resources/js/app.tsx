import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import Landing from './Pages/Landing';
import Auth from './Pages/Auth';
import App from './Pages/App';

type Page = ComponentType<Record<string, unknown>>;
const pages: Record<string, Page> = {
  Landing: Landing as unknown as Page,
  Auth: Auth as unknown as Page,
  App: App as unknown as Page,
};

createInertiaApp({
  resolve: (name) => pages[name],
  setup({ el, App: Root, props }) {
    if (el) createRoot(el).render(<Root {...props} />);
  },
});
