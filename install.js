const installButton = document.getElementById('installGame');
let deferredPrompt;

addEventListener('beforeinstallprompt', event => {
  if (!installButton) return;
  event.preventDefault();
  deferredPrompt = event;
  installButton.hidden = false;
});

installButton?.addEventListener('click', async () => {
  const prompt = deferredPrompt;
  if (!prompt) return;
  deferredPrompt = undefined;
  installButton.hidden = true;
  try {
    await prompt.prompt();
  } catch (error) {
    console.warn('Não foi possível abrir a instalação. Use o menu do navegador.', error);
  }
});

addEventListener('appinstalled', () => {
  deferredPrompt = undefined;
  if (installButton) installButton.hidden = true;
});

if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register(new URL('./service-worker.js', import.meta.url))
    .catch(error => console.warn('O modo offline do menu está indisponível.', error));
}
