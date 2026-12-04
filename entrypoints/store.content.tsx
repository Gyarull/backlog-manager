import ReactDOM from 'react-dom/client';
import { SimilarPanel } from '@/components/SimilarPanel';
import { I18nProvider } from '@/components/i18n';
import { setupReviewForm } from '@/components/reviewForm';
import '@/components/panel.css';

export default defineContentScript({
  matches: ['https://store.steampowered.com/app/*'],
  cssInjectionMode: 'ui',
  async main(ctx) {
    const appid = Number(location.pathname.match(/\/app\/(\d+)/)?.[1]);
    if (!appid) return;
    const ui = await createShadowRootUi(ctx, {
      name: 'backlog-manager-panel',
      position: 'inline',
      anchor: () => document.querySelector('#game_area_purchase') ?? document.querySelector('.page_content_ctn'),
      append: 'before',
      onMount(container) {
        const root = ReactDOM.createRoot(container);
        root.render(<I18nProvider><SimilarPanel appid={appid} /></I18nProvider>);
        return root;
      },
      onRemove: (root) => root?.unmount(),
    });
    ui.mount();
    void setupReviewForm(appid).catch(() => {}); // opcional: si Steam cambia la página, no rompe el panel
  },
});
