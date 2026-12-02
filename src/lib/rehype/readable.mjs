// rehype plugin: small changes that make long lessons easier to read.
//
// 1. Tables: every body cell gets data-label="<its column header>", so on a
//    phone the CSS can show each row as a card of "label: value" lines instead
//    of squeezing several columns into skinny strips of text.
// 2. Confidence tags such as [Certain] or [Likely: drifting] are wrapped in a
//    span so they read as a quiet marker rather than part of the sentence.
import { visit } from 'unist-util-visit';

const text = (node) =>
  node.type === 'text' ? node.value : (node.children ?? []).map(text).join('');

const CONF = /\[(Certain|Likely|Guessing)(?:[^\]\n]{0,120})\]/g;

export default function readable() {
  return (tree) => {
    visit(tree, 'element', (table) => {
      if (table.tagName !== 'table') return;
      const head = table.children.find((c) => c.type === 'element' && c.tagName === 'thead');
      const headRow = head?.children.find((c) => c.type === 'element' && c.tagName === 'tr');
      const labels = (headRow?.children ?? []).filter((c) => c.type === 'element').map((th) => text(th).trim());
      if (!labels.length) return;
      table.properties = { ...table.properties, className: [...(table.properties?.className ?? []), 'readable-table'] };
      const body = table.children.find((c) => c.type === 'element' && c.tagName === 'tbody');
      for (const tr of body?.children ?? []) {
        if (tr.type !== 'element' || tr.tagName !== 'tr') continue;
        tr.children
          .filter((c) => c.type === 'element')
          .forEach((td, i) => {
            if (labels[i]) td.properties = { ...td.properties, dataLabel: labels[i] };
          });
      }
    });

    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined || !CONF.test(node.value)) return;
      CONF.lastIndex = 0;
      if (parent.type === 'element' && ['code', 'pre', 'script', 'style'].includes(parent.tagName)) return;
      const out = [];
      let last = 0;
      for (const m of node.value.matchAll(CONF)) {
        if (m.index > last) out.push({ type: 'text', value: node.value.slice(last, m.index) });
        out.push({
          type: 'element',
          tagName: 'span',
          properties: { className: ['conf'], title: 'How sure the source is' },
          children: [{ type: 'text', value: m[0].slice(1, -1) }],
        });
        last = m.index + m[0].length;
      }
      if (last < node.value.length) out.push({ type: 'text', value: node.value.slice(last) });
      parent.children.splice(index, 1, ...out);
      return index + out.length;
    });
  };
}
