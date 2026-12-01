import ReactDOM from 'react-dom/client';
import { App } from './App';
import { I18nProvider } from '@/components/i18n';
import './style.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<I18nProvider setDocumentLang><App /></I18nProvider>);
