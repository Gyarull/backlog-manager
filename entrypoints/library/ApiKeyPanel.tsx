import { useEffect, useState } from 'react';
import { settingsItem } from '@/lib/storage';

export function ApiKeyPanel({ onSaved }: { onSaved: (msg: string) => void }) {
  const [key, setKey] = useState('');
  const [profile, setProfile] = useState('');

  useEffect(() => {
    settingsItem.getValue().then((s) => { setKey(s.apiKey ?? ''); setProfile(s.profile ?? ''); });
  }, []);

  const save = async () => {
    const s = await settingsItem.getValue();
    await settingsItem.setValue({ ...s, apiKey: key.trim() || undefined, profile: profile.trim() || undefined });
    onSaved(key.trim() ? 'API key guardada en este navegador.' : 'API key borrada.');
  };

  return (
    <section className="panel">
      <h2>API key de Steam (opcional)</h2>
      <p>
        <b>No hace falta si iniciás sesión en Steam en este navegador</b>: la extensión usa tu sesión y además ve tu
        biblioteca familiar. La API key sirve para sincronizar <b>sin sesión iniciada</b> o si la sesión falla.
        Con la key se obtienen tus juegos y horas, pero <b>no</b> los juegos compartidos por tu familia.
      </p>
      <h3>Cómo conseguirla</h3>
      <ol>
        <li>Entrá a <a href="https://steamcommunity.com/dev/apikey" target="_blank">steamcommunity.com/dev/apikey</a> con tu cuenta.</li>
        <li>En <b>Nombre de dominio</b> poné cualquier cosa, por ejemplo <code>localhost</code>. Aceptá los términos y tocá <b>Registrar</b>.</li>
        <li>Steam puede pedirte confirmarlo desde la app móvil. Las cuentas limitadas (sin compras) no pueden generar keys.</li>
        <li>Copiá la clave de 32 caracteres y pegala abajo.</li>
        <li>
          Hacé públicos los <b>detalles de juego</b> de tu perfil: en Steam, <i>Editar perfil → Configuración de privacidad →
          Detalles del juego: Público</i>. Si no, Steam devuelve la biblioteca vacía.
        </li>
      </ol>
      <p className="muted">
        La key se guarda solo en este navegador, nunca se exporta ni se envía a otro lado que no sea Steam.
        No la compartas: si se filtra, podés revocarla desde la misma página.
      </p>
      <div className="form">
        <label>API key<input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="32 caracteres" /></label>
        <label>Tu perfil<input value={profile} onChange={(e) => setProfile(e.target.value)} placeholder="URL del perfil, nombre personalizado o SteamID64" /></label>
        <button onClick={save}>Guardar</button>
      </div>
    </section>
  );
}
