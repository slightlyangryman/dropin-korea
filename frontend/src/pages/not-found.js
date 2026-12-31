import { t } from '../core/i18n.js';
import { esc } from '../core/dom.js';
export default function notFound(root) {
  root.innerHTML = `<div class="container page empty"><div class="icon">🧭</div><h1>404</h1><p>${esc(t('common.notFound'))}</p><a class="btn" href="#/">${esc(t('common.home'))}</a></div>`;
}
