// Arma el paquete para la Chrome Web Store: .output/backlog-manager-chrome-cws.zip
// Igual que el de Chrome, pero sin la clave del ID fijo (la tienda no la acepta) y avisando en la
// interfaz que las actualizaciones llegan solas desde la tienda. Uso: npm run zip:cws
import { execSync } from 'node:child_process';

execSync('npx wxt zip -b chrome', {
  stdio: 'inherit',
  env: { ...process.env, WXT_DISTRIBUTION: 'chrome-web-store' },
});
