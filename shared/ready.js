// Tells tests when a page is ready: <html data-ready="true"> means that its scripts have run and its fonts are in place.
// The build adds this to every page. It is a file of its own, because other sites load site.js.
// Importing a module again waits for the run that already started, so it doesn't run twice.
const others = [...document.querySelectorAll('script[type="module"][src]')].map(({ src }) => src).filter((src) => src !== import.meta.url);
await Promise.allSettled([...others.map((src) => import(src)), document.fonts.ready]);
document.documentElement.dataset.ready = 'true';
