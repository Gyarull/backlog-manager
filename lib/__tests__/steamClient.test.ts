import { describe, expect, it } from 'vitest';
import { externalOpenUrl, isSteamClient, takeOpenRequest } from '../steamClient';

describe('cliente de Steam', () => {
  it('reconoce el navegador del cliente de Steam', () => {
    expect(isSteamClient('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 Valve Steam Client')).toBe(true);
    expect(isSteamClient('Mozilla/5.0 ... Valve Client/1.0')).toBe(true);
    expect(isSteamClient('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0')).toBe(false);
  });

  it('arma el steam:// con la marca y sin el ancla', () => {
    expect(externalOpenUrl('https://store.steampowered.com/app/374320/DARK_SOULS_III/?l=spanish#app_reviews_hash'))
      .toBe('steam://openurl_external/https://store.steampowered.com/app/374320/DARK_SOULS_III/?l=spanish&backlog-manager=open');
  });

  it('detecta la marca al llegar y devuelve la URL limpia', () => {
    expect(takeOpenRequest('https://store.steampowered.com/app/374320/?l=spanish&backlog-manager=open'))
      .toBe('https://store.steampowered.com/app/374320/?l=spanish');
    expect(takeOpenRequest('https://store.steampowered.com/app/374320/')).toBeNull();
    expect(takeOpenRequest('https://store.steampowered.com/app/374320/?backlog-manager=otra')).toBeNull();
  });
});
