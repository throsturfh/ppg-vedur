import { useEffect, useState } from 'react';

function standalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
}

function ios(): boolean {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function InstallButton() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  const [help, setHelp] = useState(false);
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

  if (hidden) return null;

  async function install() {
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') setHidden(true);
      setPrompt(null);
      return;
    }
    setHelp(true);
  }

  return (
    <>
      <button type="button" className="install" onClick={() => void install()}>Setja upp sem app</button>
      {help && (
        <div className="modal" role="presentation" onClick={() => setHelp(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="install-title" onClick={(event) => event.stopPropagation()}>
            <h2 id="install-title">Setja upp í síma</h2>
            {apple ? (
              <ol>
                <li>Ýttu á Deila</li>
                <li>Veldu Bæta við heimaskjá</li>
              </ol>
            ) : (
              <p>Uppsetning opnast í Chrome á Android. Í Safari: Deila, svo Bæta við heimaskjá.</p>
            )}
            <button type="button" onClick={() => setHelp(false)} autoFocus>Loka</button>
          </div>
        </div>
      )}
    </>
  );
}
