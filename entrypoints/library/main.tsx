import ReactDOM from 'react-dom/client';
import { App } from './App';
import { NotificationsProvider } from './Notifications';
import { I18nProvider } from '@/components/i18n';
import './style.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<I18nProvider setDocumentLang><NotificationsProvider><App /></NotificationsProvider></I18nProvider>);
