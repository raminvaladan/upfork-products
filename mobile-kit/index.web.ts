import '@expo/metro-runtime';
import { registerRootComponent } from 'expo';

import { showPhoneFrame } from './shell/frame';

// On a wide screen the page becomes a phone frame whose iframe loads the shell
// itself, so every demo sees a 375x812 window, as it will on UpFork.
if (!showPhoneFrame()) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Shell } = require('./shell/shell') as typeof import('./shell/shell');
  registerRootComponent(Shell);
}
