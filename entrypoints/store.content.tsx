import ReactDOM from 'react-dom/client';
import { SimilarPanel } from '@/components/SimilarPanel';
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
        root.render(<SimilarPanel appid={appid} />);
        return root;
      },
      onRemove: (root) => root?.unmount(),
    });
    ui.mount();
  },
});
