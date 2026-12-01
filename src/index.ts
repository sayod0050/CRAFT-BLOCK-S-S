import { GameEngine } from './engine/GameEngine';

document.addEventListener('DOMContentLoaded', () => {
  const mount = document.getElementById('canvas-mount');
  const uiRoot = document.getElementById('ui-root');
  if (!mount || !uiRoot) return;

  const engine = new GameEngine(mount, uiRoot);

  window.addEventListener('unload', () => {
    engine.dispose();
  });
});
