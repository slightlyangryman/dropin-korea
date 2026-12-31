import { get } from '../core/api.js';
import { t, lang } from '../core/i18n.js';
import { esc } from '../core/dom.js';
import { md } from '../features/legal/markdown.js';

const DOCS = ['terms', 'privacy', 'refund', 'safety', 'location', 'partner'];
export default async function legal(root, { doc }) {
  const d = await get(`/api/legal/${doc}?lang=${lang()}`);
  root.innerHTML = `<div class="container page"><div class="console"><nav class="side-nav" aria-label="Legal">${DOCS.map((x) => `<button role="tab" aria-selected="${x === doc}" onclick="location.hash='#/legal/${x}'">${esc(t('legal.' + x))}</button>`).join('')}</nav>
    <article class="card card--pad md">${md(d.markdown)}<p class="subtle">${esc(d.version || '')}</p></article></div></div>`;
}
