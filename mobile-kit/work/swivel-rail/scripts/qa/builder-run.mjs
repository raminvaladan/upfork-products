// UpFork's mobile builder (irinlayer/builder/build.mjs), unchanged, for a job whose assets a local server hosts.
//
// The posters' page comes from https://preview.upfork.invalid. Chrome's Local Network Access refuses that page any
// request to the loopback address space ("Permission was denied for this request to access the `loopback` address
// space"), even with the builder's guard and policy allowing the origin, so every garment drew as the failed-picture
// silhouette. On UpFork's server the assets come from https://upfork.dev, a public address, which that rule never
// touches. This runner only adds that one feature to Chrome's --disable-features before the builder starts it.
//
// cd irinlayer/builder && node <this file> <job.json>
// The builder's own copy, at the file its import("puppeteer-core") resolves to, so both share one module.
import puppeteer from 'file:///C:/Ramin/irinlayer/irinlayer/builder/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const launch = puppeteer.launch.bind(puppeteer);
puppeteer.launch = (options = {}) =>
  launch({ ...options, args: [...(options.args ?? []), '--disable-features=LocalNetworkAccessChecks'] });
await import(new URL('file:///C:/Ramin/irinlayer/irinlayer/builder/build.mjs').href);
