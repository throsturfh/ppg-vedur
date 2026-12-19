import { useEffect, useState } from 'react';

function standalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
}

function ios(): boolean {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function InstallSection() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  const [apple, setApple] = useState(false);

  useEffect(() => {
    if (standalone()) {
      setHidden(true);
      return;
    }
    setApple(ios());
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setHidden(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setHidden(true);
    setPrompt(null);
  }

  if (hidden) {
    return (
      <section className="install-block">
        <h3>Setja upp sem app</h3>
        <p className="quiet">Veðurgluggi er þegar settur upp á þessu tæki.</p>
      </section>
    );
  }

  return (
    <section className="install-block">
      <h3>Setja upp sem app</h3>
      {prompt ? (
        <button type="button" className="install" onClick={() => void install()}>Setja upp sem app</button>
      ) : (
        <p className="quiet">Settu Veðurglugga upp á heimaskjáinn til að opna hann eins og app.</p>
      )}
      {apple ? (
        <ol>
          <li>Ýttu á Deila</li>
          <li>Veldu Bæta við heimaskjá</li>
        </ol>
      ) : (
        <ol>
          <li>Í Chrome á Android: opnaðu valmynd og veldu Setja upp app eða Bæta við heimaskjá.</li>
          <li>Í Safari: Deila, svo Bæta við heimaskjá.</li>
        </ol>
      )}
    </section>
  );
}
