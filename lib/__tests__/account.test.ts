import { describe, expect, it } from 'vitest';
import { accountState } from '../account';

const A = { steamid: '76561198000000001', linkedAt: 1, name: 'A' };
const sA = { steamid: '76561198000000001', name: 'A' };
const sB = { steamid: '76561198000000002', name: 'B' };

describe('accountState', () => {
  it('sin sesión y sin cuenta', () => {
    expect(accountState(null, null)).toEqual({ kind: 'none' });
  });
  it('con sesión, sin vincular', () => {
    expect(accountState(sB, null)).toEqual({ kind: 'session', session: sB });
  });
  it('vinculada y con sesión de esa cuenta', () => {
    expect(accountState(sA, A)).toEqual({ kind: 'linked', account: A, session: sA });
  });
  it('vinculada, con sesión de otra cuenta', () => {
    expect(accountState(sB, A)).toEqual({ kind: 'other', account: A, session: sB });
  });
  it('vinculada, sin sesión', () => {
    expect(accountState(null, A)).toEqual({ kind: 'linkedNoSession', account: A });
  });
});
