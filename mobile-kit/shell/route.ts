import type { Route } from './types';

/** On a phone there is no URL: the shell starts on its list, following the phone's theme. */
export function readRoute(): Route {
  return { demo: null, theme: 'auto', chrome: true };
}

export function writeRoute(_route: Route): void {}
