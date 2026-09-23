// Minimal DOM for render-contract tests, not a browser/layout substitute.
export class Node {
  constructor(tag, text = '') {
    this.tag = tag;
    this.ownText = text;
    this.children = [];
    this.attrs = {};
    this.style = {};
  }
  setAttribute(k,v) { this.attrs[k] = String(v); }
  addEventListener() {}
  appendChild(node) { this.children.push(node); return node; }
  insertBefore(node, before) {
    const i = this.children.indexOf(before);
    this.children.splice(i < 0 ? this.children.length : i,0,node);
    return node;
  }
  get firstChild() { return this.children[0]; }
  set innerHTML(value) {
    if (value !== '') throw new Error('Test DOM only supports clearing innerHTML');
    this.children = []; this.ownText = '';
  }
  set textContent(value) { this.ownText = String(value); this.children = []; }
  get textContent() { return this.ownText + this.children.map(n => n.textContent).join(''); }
  getBoundingClientRect() { return {width:1080,left:0,top:0}; }
}

export function installDOM() {
  globalThis.document = {
    createElement: tag => new Node(tag),
    createElementNS: (_ns,tag) => new Node(tag),
    createTextNode: text => new Node('#text',text),
  };
}
export function findAll(node, test) {
  return [...(test(node) ? [node] : []), ...node.children.flatMap(c => findAll(c,test))];
}
