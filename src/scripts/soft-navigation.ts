// Links and searches marked with data-soft change the page without loading it anew: the next page is fetched and
// <main> is changed where it differs, so the 3D room, focus and scroll position stay. Without scripts they are plain links.
type Attributes = Element & { value?: string; checked?: boolean };

/** Makes the children of one element the same as those of another and keeps what is equal. */
export function morph(from: Node, to: Node): void {
  const old = [...from.childNodes];
  const next = [...to.childNodes];
  next.forEach((node, index) => {
    const current = old[index];
    if (!current) return void from.appendChild(node);
    if (current.nodeName !== node.nodeName) return void from.replaceChild(node, current);
    if (!(current instanceof Element) || !(node instanceof Element)) {
      if (current.nodeValue !== node.nodeValue) current.nodeValue = node.nodeValue;
      return;
    }
    if (current.hasAttribute('data-keep') && node.hasAttribute('data-keep')) return;
    for (const { name } of [...current.attributes]) if (!node.hasAttribute(name)) current.removeAttribute(name);
    for (const { name, value } of node.attributes)
      if (current.getAttribute(name) !== value) current.setAttribute(name, value);
    if (current instanceof HTMLInputElement && current !== document.activeElement)
      (current as Attributes).value = node.getAttribute('value') ?? '';
    morph(current, node);
  });
  old.slice(next.length).forEach((node) => from.removeChild(node));
}

let running: AbortController | null = null;

export async function go(
  address: string,
  change: 'push' | 'replace' | 'none',
  done: (url: URL) => void,
): Promise<void> {
  const url = new URL(address, location.href);
  running?.abort();
  const mine = (running = new AbortController());
  try {
    const response = await fetch(url, { signal: mine.signal, headers: { accept: 'text/html' } });
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || response.redirected || !type.includes('text/html')) throw new Error('not a page');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (mine.signal.aborted) return;
    if (change === 'push') history.pushState(null, '', url);
    if (change === 'replace') history.replaceState(null, '', url);
    document.title = page.title;
    morph(document.getElementById('main')!, page.getElementById('main')!);
    for (const id of ['language', 'nav']) {
      const [old, next] = [document.getElementById(id), page.getElementById(id)];
      if (id === 'language') old?.setAttribute('href', next?.getAttribute('href') ?? '/');
      else if (old && next) morph(old, next);
    }
    done(url);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) location.assign(url);
  }
}
