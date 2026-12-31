import { esc } from '../../core/dom.js';
/** 법률 문서용 경량 마크다운 렌더러 (헤딩·목록·표·인용·굵게·링크) */
export function md(src) {
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:[^)]+|#[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\[([^\]]+)\]/g, '<span class="todo">[$1]</span>');
  const lines = src.split(/\r?\n/); let out = ''; let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^#{1,3} /.test(l)) { const n = l.match(/^#+/)[0].length; out += `<h${n}>${inline(l.slice(n + 1))}</h${n}>`; i++; }
    else if (/^\|/.test(l)) {
      const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      out += `<table><thead><tr>${cells(rows[0]).map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(2).map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    } else if (/^> /.test(l)) { let b = ''; while (i < lines.length && /^> /.test(lines[i])) b += inline(lines[i++].slice(2)) + ' '; out += `<blockquote>${b}</blockquote>`; }
    else if (/^(- |\d+\. )/.test(l)) {
      const ol = /^\d+\. /.test(l); let items = '';
      while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) items += `<li>${inline(lines[i++].replace(/^(- |\d+\. )/, ''))}</li>`;
      out += ol ? `<ol>${items}</ol>` : `<ul>${items}</ul>`;
    } else if (l.trim()) { let p = ''; while (i < lines.length && lines[i].trim() && !/^(#|\||> |- |\d+\. )/.test(lines[i])) p += inline(lines[i++]) + ' '; out += `<p>${p}</p>`; }
    else i++;
  }
  return out;
}
