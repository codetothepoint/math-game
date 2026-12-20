// A tiny element builder. Text always goes in as text, never as HTML.

type Child = Node | string | null | undefined | false
type Attrs = Readonly<Record<string, string | undefined>>

export function el(tag: string, attrs: Attrs = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== undefined) node.setAttribute(key, value)
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue
    node.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return node
}

export function link(href: string, text: string, attrs: Attrs = {}): HTMLElement {
  return el('a', { ...attrs, href }, text)
}
