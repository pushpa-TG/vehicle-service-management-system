const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.CLIENT_PORT || 5173);
const API_HOST = 'localhost';
const API_PORT = Number(process.env.API_PORT || 5000);
const CLIENT_ROOT = __dirname;

/**
 * Resolve relative import paths in client/src to explicit file paths
 */
function resolveImport(importerRelDir, spec) {
  if (spec === 'react') return '/@modules/react.js';
  if (spec === 'react-dom/client' || spec === 'react-dom') return '/@modules/react-dom.js';
  if (spec === 'react-router-dom') return '/@modules/react-router-dom.js';
  if (spec === 'lucide-react') return '/@modules/lucide-react.js';

  if (spec.startsWith('.')) {
    const joined = path.posix.normalize(path.posix.join(importerRelDir, spec));
    const candidates = [joined, `${joined}.jsx`, `${joined}.js`, `${joined}/index.jsx`, `${joined}/index.js`];
    for (const c of candidates) {
      const diskPath = path.join(CLIENT_ROOT, c);
      if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
        return c.startsWith('/') ? c : `/${c}`;
      }
    }
    return joined.startsWith('/') ? joined : `/${joined}`;
  }
  return spec;
}

/**
 * Compiler that transforms ES module imports & JSX into valid browser ES Module JS
 */
function transformJsxModule(sourceCode, relFilePath) {
  const importerDir = path.posix.dirname(relFilePath);
  let code = sourceCode;

  // Replace import.meta.env
  code = code.replace(/import\.meta\.env\.VITE_API_URL/g, '"/api"');
  code = code.replace(/import\.meta\.env/g, '({ VITE_API_URL: "/api" })');

  // Strip CSS imports (loaded in index.html)
  code = code.replace(/^\s*import\s+['"][^'"]+\.css['"];?\s*$/gm, '');

  // Rewrite module import specifiers
  code = code.replace(
    /(\bimport\s+(?:[\s\S]*?\s+from\s+)?['"])([^'"]+)(['"])/g,
    (_, pre, spec, post) => `${pre}${resolveImport(importerDir, spec)}${post}`
  );

  // Ensure React is imported if not already present
  if (!/\bimport\s+React\b/.test(code)) {
    code = `import React from '/@modules/react.js';\n` + code;
  }

  return compileJsxSyntax(code);
}

/**
 * Tokenizing recursive JSX-to-React.createElement compiler
 */
function compileJsxSyntax(input) {
  let i = 0;
  const len = input.length;

  function isIdentStart(ch) {
    return /[A-Za-z_$]/.test(ch);
  }
  function isIdentChar(ch) {
    return /[A-Za-z0-9_$.-]/.test(ch);
  }

  // Determine if '<' at pos is a JSX tag rather than a less-than comparison
  function isJsxStart(pos, prevNonSpaceChar) {
    if (input[pos] !== '<') return false;
    const next = input[pos + 1];
    if (next === '>') return true; // Fragment <>
    if (!isIdentStart(next)) return false;

    // Look at preceding non-whitespace character
    // In JS, JSX can follow: ( , = : [ ? ! & | { } ; return
    if (!prevNonSpaceChar) return true;
    if ('(,=:[?!&|{};>'.includes(prevNonSpaceChar)) return true;

    // Also check if preceded by keyword like 'return', 'case', 'else', '=>', '&&', '||'
    const before = input.slice(Math.max(0, pos - 20), pos).trimEnd();
    if (/(?:return|case|else|=>|\?|:|&&|\|\|)$/.test(before)) return true;
    return false;
  }

  function parseJsCode(stopChars = null, trackBraces = false) {
    let out = '';
    let braceDepth = 0;
    let parenDepth = 0;
    let bracketDepth = 0;
    let prevNonSpace = '';

    while (i < len) {
      const ch = input[i];

      if (stopChars && braceDepth === 0 && parenDepth === 0 && bracketDepth === 0 && stopChars.includes(ch)) {
        break;
      }

      // Comments
      if (ch === '/' && input[i + 1] === '/') {
        const start = i;
        while (i < len && input[i] !== '\n') i++;
        out += input.slice(start, i);
        continue;
      }
      if (ch === '/' && input[i + 1] === '*') {
        const start = i;
        i += 2;
        while (i < len && !(input[i] === '*' && input[i + 1] === '/')) i++;
        i += 2;
        out += input.slice(start, i);
        continue;
      }

      // Strings
      if (ch === "'" || ch === '"') {
        const quote = ch;
        let str = ch;
        i++;
        while (i < len) {
          const c = input[i++];
          str += c;
          if (c === '\\' && i < len) {
            str += input[i++];
          } else if (c === quote) {
            break;
          }
        }
        out += str;
        prevNonSpace = quote;
        continue;
      }

      // Template literals
      if (ch === '`') {
        let tpl = '`';
        i++;
        while (i < len) {
          const c = input[i++];
          if (c === '\\' && i < len) {
            tpl += c + input[i++];
          } else if (c === '$' && input[i] === '{') {
            i++; // skip '{'
            tpl += '${' + parseJsCode('}', true) + '}';
            if (input[i] === '}') i++;
          } else if (c === '`') {
            tpl += '`';
            break;
          } else {
            tpl += c;
          }
        }
        out += tpl;
        prevNonSpace = '`';
        continue;
      }

      // Regex literals (basic detection after ( , = : [ ! & | ? return)
      if (
        ch === '/' &&
        input[i + 1] !== '/' &&
        input[i + 1] !== '*' &&
        (!prevNonSpace || '(,=:[!&|?;{}'.includes(prevNonSpace))
      ) {
        let rx = '/';
        i++;
        let inClass = false;
        while (i < len) {
          const c = input[i++];
          rx += c;
          if (c === '\\' && i < len) {
            rx += input[i++];
          } else if (c === '[') {
            inClass = true;
          } else if (c === ']') {
            inClass = false;
          } else if (c === '/' && !inClass) {
            while (i < len && /[gimsuy]/.test(input[i])) {
              rx += input[i++];
            }
            break;
          }
        }
        out += rx;
        prevNonSpace = '/';
        continue;
      }

      // JSX Start
      if (ch === '<' && isJsxStart(i, prevNonSpace)) {
        out += parseJsxElement();
        prevNonSpace = ')';
        continue;
      }

      if (ch === '{') braceDepth++;
      else if (ch === '}') {
        if (trackBraces && braceDepth === 0) break;
        braceDepth--;
      } else if (ch === '(') parenDepth++;
      else if (ch === ')') parenDepth--;
      else if (ch === '[') bracketDepth++;
      else if (ch === ']') bracketDepth--;

      if (!/\s/.test(ch)) prevNonSpace = ch;
      out += ch;
      i++;
    }

    return out;
  }

  function skipSpaces() {
    while (i < len && /\s/.test(input[i])) i++;
  }

  function parseJsxElement() {
    i++; // consume '<'
    // Check Fragment <>
    if (input[i] === '>') {
      i++; // consume '>'
      const children = parseJsxChildren('');
      return `React.createElement(React.Fragment, null${children.length ? ', ' + children.join(', ') : ''})`;
    }

    // Read Tag Name
    let tagName = '';
    while (i < len && isIdentChar(input[i])) {
      tagName += input[i++];
    }

    const isComponent = /^[A-Z]/.test(tagName) || tagName.includes('.');
    const tagExpr = isComponent ? tagName : JSON.stringify(tagName);

    // Parse attributes
    const propsList = [];
    let spreads = [];

    while (i < len) {
      skipSpaces();
      if (input[i] === '>' || (input[i] === '/' && input[i + 1] === '>')) {
        break;
      }

      // Spread attribute {...obj}
      if (input[i] === '{' && input[i + 1] === '.' && input[i + 2] === '.' && input[i + 3] === '.') {
        i += 4;
        const expr = parseJsCode('}', true);
        if (input[i] === '}') i++;
        spreads.push(expr);
        continue;
      }

      // Attribute name
      let attrName = '';
      while (i < len && /[A-Za-z0-9_:-]/.test(input[i])) {
        attrName += input[i++];
      }
      if (!attrName) {
        i++;
        continue;
      }

      skipSpaces();
      if (input[i] === '=') {
        i++; // consume '='
        skipSpaces();
        if (input[i] === '"' || input[i] === "'") {
          const q = input[i++];
          let val = '';
          while (i < len && input[i] !== q) {
            val += input[i++];
          }
          if (input[i] === q) i++;
          propsList.push(`${JSON.stringify(attrName)}: ${JSON.stringify(val)}`);
        } else if (input[i] === '{') {
          i++; // consume '{'
          const expr = parseJsCode('}', true);
          if (input[i] === '}') i++;
          propsList.push(`${JSON.stringify(attrName)}: (${expr})`);
        }
      } else {
        propsList.push(`${JSON.stringify(attrName)}: true`);
      }
    }

    let propsCode = 'null';
    if (propsList.length > 0 && spreads.length === 0) {
      propsCode = `{ ${propsList.join(', ')} }`;
    } else if (spreads.length > 0) {
      propsCode = `Object.assign({}, ${spreads.join(', ')}, { ${propsList.join(', ')} })`;
    }

    // Self-closing tag '/>'
    if (input[i] === '/' && input[i + 1] === '>') {
      i += 2;
      return `React.createElement(${tagExpr}, ${propsCode})`;
    }

    // Opening tag '>'
    if (input[i] === '>') i++;

    const children = parseJsxChildren(tagName);
    return `React.createElement(${tagExpr}, ${propsCode}${children.length ? ', ' + children.join(', ') : ''})`;
  }

  function parseJsxChildren(closingTag) {
    const children = [];
    let textBuffer = '';

    function flushText() {
      if (!textBuffer) return;
      // Clean multi-line JSX indentation whitespace like Babel
      const lines = textBuffer.split(/\r?\n/);
      let cleaned = '';
      if (lines.length === 1) {
        cleaned = lines[0];
      } else {
        const trimmedLines = lines
          .map((l, idx) => {
            let s = l;
            if (idx > 0) s = s.replace(/^\s+/, '');
            if (idx < lines.length - 1) s = s.replace(/\s+$/, '');
            return s;
          })
          .filter((l) => l.length > 0);
        cleaned = trimmedLines.join(' ');
      }
      textBuffer = '';
      if (cleaned) {
        children.push(JSON.stringify(cleaned));
      }
    }

    while (i < len) {
      // Closing tag </tagName> or </>
      if (input[i] === '<' && input[i + 1] === '/') {
        flushText();
        i += 2;
        while (i < len && input[i] !== '>') i++;
        if (input[i] === '>') i++;
        break;
      }

      // Nested JSX Element
      if (input[i] === '<' && (input[i + 1] === '>' || isIdentStart(input[i + 1]))) {
        flushText();
        children.push(parseJsxElement());
        continue;
      }

      // JSX Expression { ... }
      if (input[i] === '{') {
        flushText();
        i++; // consume '{'
        skipSpaces();
        // Check empty comment {/* ... */}
        const expr = parseJsCode('}', true)
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/\/\/.*$/gm, '')
          .trim();
        if (input[i] === '}') i++;
        if (expr) {
          children.push(`(${expr})`);
        }
        continue;
      }

      textBuffer += input[i++];
    }

    flushText();
    return children;
  }

  return parseJsCode();
}

// ============================================================================
// Self-Contained Browser ES Modules for React, ReactDOM, ReactRouter & Lucide
// ============================================================================

const REACT_MODULE_CODE = `
let currentComponent = null;
let hookCursor = 0;
let rootUpdater = null;
let pendingEffects = [];

export function __setRootUpdater(fn) {
  rootUpdater = fn;
}

export function __scheduleRender() {
  if (rootUpdater) rootUpdater();
}

export function __runEffects() {
  const list = pendingEffects.slice();
  pendingEffects = [];
  for (const eff of list) {
    if (eff.cleanup && typeof eff.cleanup === 'function') {
      try { eff.cleanup(); } catch (e) {}
    }
    try {
      const cleanup = eff.fn();
      if (typeof cleanup === 'function') eff.hook.cleanup = cleanup;
    } catch (e) {
      console.error('[Effect Error]:', e);
    }
  }
}

export const Fragment = Symbol.for('react.fragment');
export const StrictMode = ({ children }) => children;

export function createElement(type, props, ...children) {
  const flatChildren = [];
  function flatten(arr) {
    for (const item of arr) {
      if (Array.isArray(item)) flatten(item);
      else if (item !== null && item !== undefined && item !== false && item !== true) {
        flatChildren.push(item);
      }
    }
  }
  flatten(children);
  return {
    type,
    props: {
      ...(props || {}),
      children: flatChildren.length === 0 ? undefined : flatChildren.length === 1 ? flatChildren[0] : flatChildren
    }
  };
}

export function useState(initialValue) {
  const comp = currentComponent;
  const idx = hookCursor++;
  if (comp.hooks.length <= idx) {
    const val = typeof initialValue === 'function' ? initialValue() : initialValue;
    comp.hooks.push({ state: val });
  }
  const hook = comp.hooks[idx];
  const setState = (nextVal) => {
    const resolved = typeof nextVal === 'function' ? nextVal(hook.state) : nextVal;
    if (!Object.is(resolved, hook.state)) {
      hook.state = resolved;
      __scheduleRender();
    }
  };
  return [hook.state, setState];
}

export function useEffect(fn, deps) {
  const comp = currentComponent;
  const idx = hookCursor++;
  if (comp.hooks.length <= idx) {
    const hook = { deps: undefined, cleanup: null };
    comp.hooks.push(hook);
    pendingEffects.push({ fn, hook, cleanup: null });
    hook.deps = deps;
    return;
  }
  const hook = comp.hooks[idx];
  let changed = !deps || !hook.deps || deps.length !== hook.deps.length;
  if (!changed && deps) {
    for (let i = 0; i < deps.length; i++) {
      if (!Object.is(deps[i], hook.deps[i])) {
        changed = true;
        break;
      }
    }
  }
  if (changed) {
    pendingEffects.push({ fn, hook, cleanup: hook.cleanup });
    hook.deps = deps;
  }
}

export function createContext(defaultValue) {
  const ctx = {
    _currentValue: defaultValue,
    Provider: function ContextProvider({ value, children }) {
      ctx._currentValue = value;
      return children;
    }
  };
  return ctx;
}

export function useContext(ctx) {
  return ctx._currentValue;
}

export function __beginComponent(instance) {
  currentComponent = instance;
  hookCursor = 0;
}

export function __endComponent() {
  currentComponent = null;
}

const React = {
  createElement,
  Fragment,
  StrictMode,
  useState,
  useEffect,
  createContext,
  useContext
};

export default React;
`;

const REACT_DOM_MODULE_CODE = `
import React, { Fragment, __setRootUpdater, __runEffects, __beginComponent, __endComponent } from '/@modules/react.js';

const SVG_TAGS = new Set(['svg', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'g']);

function renderVNode(vnode, compCache, nextCache, pathKey) {
  if (vnode === null || vnode === undefined || typeof vnode === 'boolean') {
    return document.createTextNode('');
  }
  if (typeof vnode === 'string' || typeof vnode === 'number') {
    return document.createTextNode(String(vnode));
  }
  if (Array.isArray(vnode)) {
    const frag = document.createDocumentFragment();
    vnode.forEach((child, idx) => {
      frag.appendChild(renderVNode(child, compCache, nextCache, pathKey + '.' + idx));
    });
    return frag;
  }
  if (vnode.type === Fragment) {
    const frag = document.createDocumentFragment();
    const ch = vnode.props?.children;
    const arr = Array.isArray(ch) ? ch : ch !== undefined ? [ch] : [];
    arr.forEach((child, idx) => {
      frag.appendChild(renderVNode(child, compCache, nextCache, pathKey + '.f' + idx));
    });
    return frag;
  }
  if (typeof vnode.type === 'function') {
    const compKey = pathKey + ':' + (vnode.type.name || 'Anon');
    let instance = compCache.get(compKey);
    if (!instance || instance.type !== vnode.type) {
      instance = { type: vnode.type, hooks: [] };
    }
    nextCache.set(compKey, instance);
    __beginComponent(instance);
    let rendered = null;
    try {
      rendered = vnode.type(vnode.props || {});
    } finally {
      __endComponent();
    }
    return renderVNode(rendered, compCache, nextCache, compKey);
  }

  // Host DOM element
  const tag = String(vnode.type);
  const isSvg = SVG_TAGS.has(tag);
  const el = isSvg
    ? document.createElementNS('http://www.w3.org/2000/svg', tag)
    : document.createElement(tag);

  const props = vnode.props || {};
  let selectValueToSet = undefined;

  for (const [k, v] of Object.entries(props)) {
    if (k === 'children' || k === 'key' || v === undefined || v === null) continue;
    if (k === 'className') {
      if (isSvg) el.setAttribute('class', v);
      else el.className = v;
    } else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sv !== undefined && sv !== null) {
          if (
            typeof sv === 'number' &&
            !['opacity', 'zIndex', 'fontWeight', 'lineHeight', 'flex', 'flexGrow', 'flexShrink'].includes(sk)
          ) {
            el.style[sk] = sv + 'px';
          } else {
            el.style[sk] = sv;
          }
        }
      }
    } else if (k.startsWith('on') && typeof v === 'function') {
      const evt = k.slice(2).toLowerCase();
      if (evt === 'change' && (tag === 'input' || tag === 'textarea')) {
        el.addEventListener('input', v);
      } else {
        el.addEventListener(evt, v);
      }
    } else if (k === 'checked') {
      el.checked = Boolean(v);
    } else if (k === 'disabled') {
      el.disabled = Boolean(v);
    } else if (k === 'required') {
      el.required = Boolean(v);
    } else if (k === 'value') {
      if (tag === 'select') {
        selectValueToSet = String(v);
      } else {
        el.value = String(v);
        el.setAttribute('value', String(v));
      }
    } else {
      el.setAttribute(k, String(v));
    }
  }

  const ch = props.children;
  const arr = Array.isArray(ch) ? ch : ch !== undefined ? [ch] : [];
  arr.forEach((child, idx) => {
    el.appendChild(renderVNode(child, compCache, nextCache, pathKey + '.' + tag + idx));
  });

  if (selectValueToSet !== undefined) {
    el.value = selectValueToSet;
  }

  return el;
}

export function createRoot(container) {
  let rootVNode = null;
  let compCache = new Map();
  let renderPending = false;

  function performRender() {
    renderPending = false;
    if (!rootVNode) return;

    // Preserve active input focus and cursor selection across state updates
    const active = document.activeElement;
    let focusInfo = null;
    if (active && container.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
      const allInputs = Array.from(container.querySelectorAll('input, textarea, select'));
      focusInfo = {
        index: allInputs.indexOf(active),
        tag: active.tagName,
        name: active.getAttribute('name'),
        placeholder: active.getAttribute('placeholder'),
        selStart: active.selectionStart,
        selEnd: active.selectionEnd
      };
    }

    const nextCache = new Map();
    const domTree = renderVNode(rootVNode, compCache, nextCache, 'root');
    compCache = nextCache;
    container.innerHTML = '';
    container.appendChild(domTree);

    if (focusInfo && focusInfo.index >= 0) {
      const newInputs = Array.from(container.querySelectorAll('input, textarea, select'));
      const target = newInputs[focusInfo.index];
      if (target && target.tagName === focusInfo.tag) {
        target.focus();
        try {
          if (typeof focusInfo.selStart === 'number' && target.setSelectionRange && target.type !== 'date' && target.type !== 'number' && target.type !== 'email' && target.type !== 'checkbox') {
            target.setSelectionRange(focusInfo.selStart, focusInfo.selEnd);
          }
        } catch (e) {}
      }
    }

    __runEffects();
  }

  __setRootUpdater(() => {
    if (!renderPending) {
      renderPending = true;
      queueMicrotask(performRender);
    }
  });

  return {
    render(vnode) {
      rootVNode = vnode;
      performRender();
    }
  };
}

export default { createRoot };
`;

const REACT_ROUTER_MODULE_CODE = `
import React, { useState, useEffect, __scheduleRender } from '/@modules/react.js';

export function BrowserRouter({ children }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const onPop = () => setTick((t) => t + 1);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return children;
}

export function useLocation() {
  return {
    pathname: window.location.pathname || '/dashboard',
    search: window.location.search || ''
  };
}

export function useNavigate() {
  return function navigate(to, options = {}) {
    if (options.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    window.dispatchEvent(new PopStateEvent('popstate'));
    __scheduleRender();
  };
}

export function useSearchParams() {
  const params = new URLSearchParams(window.location.search);
  const setParams = (obj) => {
    const next = new URLSearchParams(obj).toString();
    const url = window.location.pathname + (next ? '?' + next : '');
    window.history.pushState({}, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  return [params, setParams];
}

export function Navigate({ to, replace = false }) {
  useEffect(() => {
    if (window.location.pathname !== to) {
      if (replace) window.history.replaceState({}, '', to);
      else window.history.pushState({}, '', to);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }, [to, replace]);
  return null;
}

export function Link({ to, children, className, style, title }) {
  const handleClick = (e) => {
    e.preventDefault();
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  return React.createElement('a', { href: to, onClick: handleClick, className, style, title }, children);
}

export function NavLink({ to, children, className, onClick }) {
  const pathname = window.location.pathname;
  const isActive = pathname === to || (to !== '/' && pathname.startsWith(to));
  const resolvedClass = typeof className === 'function' ? className({ isActive }) : className;
  const handleClick = (e) => {
    e.preventDefault();
    if (onClick) onClick(e);
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  return React.createElement('a', { href: to, onClick: handleClick, className: resolvedClass }, children);
}

export function Route() {
  return null;
}

export function Routes({ children }) {
  const pathname = window.location.pathname || '/';
  const arr = Array.isArray(children) ? children : [children];
  let fallback = null;
  for (const child of arr) {
    if (!child || !child.props) continue;
    const routePath = child.props.path;
    if (routePath === '*') {
      fallback = child.props.element;
      continue;
    }
    if (routePath === pathname) {
      return child.props.element;
    }
  }
  return fallback;
}
`;

const LUCIDE_MODULE_CODE = `
import React from '/@modules/react.js';

function createIcon(paths) {
  return function IconComponent({ size = 18, color = 'currentColor', style }) {
    return React.createElement(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: color,
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        style
      },
      ...paths.map((d) => React.createElement('path', { d }))
    );
  };
}

export const Wrench = createIcon(['M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z']);
export const Users = createIcon(['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75']);
export const Car = createIcon(['M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2', 'M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0']);
export const CalendarCheck = createIcon(['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M9 16l2 2 4-4']);
export const CalendarPlus = createIcon(['M8 2v4', 'M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M12 14v4', 'M10 16h4']);
export const Clock = createIcon(['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2']);
export const CheckCircle2 = createIcon(['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M9 12l2 2 4-4']);
export const IndianRupee = createIcon(['M6 3h12', 'M6 8h12', 'M6 13l8.5 8', 'M6 13h3a4 4 0 0 0 0-8']);
export const BarChart3 = createIcon(['M3 3v18h18', 'M18 17V9', 'M13 17V5', 'M8 17v-3']);
export const PieChart = createIcon(['M21.21 15.89A10 10 0 1 1 8 2.83', 'M22 12A10 10 0 0 0 12 2v10z']);
export const ArrowRight = createIcon(['M5 12h14', 'M12 5l7 7-7 7']);
export const LayoutDashboard = createIcon(['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z']);
export const UserCog = createIcon(['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M19 16v6', 'M22 19h-6']);
export const Activity = createIcon(['M22 12h-4l-3 9L9 3l-3 9H2']);
export const Receipt = createIcon(['M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z', 'M14 8H8', 'M16 12H8', 'M13 16H8']);
export const History = createIcon(['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5', 'M12 7v5l4 2']);
export const UserCircle = createIcon(['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662']);
export const LogOut = createIcon(['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9']);
export const Sun = createIcon(['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2v2', 'M12 20v2', 'M4.93 4.93l1.41 1.41', 'M17.66 17.66l1.41 1.41', 'M2 12h2', 'M20 12h2', 'M6.34 17.66l-1.41 1.41', 'M19.07 4.93l-1.41 1.41']);
export const Moon = createIcon(['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z']);
export const Menu = createIcon(['M4 12h16', 'M4 6h16', 'M4 18h16']);
export const X = createIcon(['M18 6 6 18', 'M6 6l12 12']);
export const Printer = createIcon(['M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 9V3h12v6', 'M6 14h12v8H6z']);
export const ShieldCheck = createIcon(['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z', 'M9 12l2 2 4-4']);
export const UserCheck = createIcon(['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M16 11l2 2 4-4']);
export const Lock = createIcon(['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4']);
export const Mail = createIcon(['M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z', 'M22 6l-10 7L2 6']);
export const UserPlus = createIcon(['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M19 8v6', 'M22 11h-6']);
export const Search = createIcon(['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3']);
export const Edit2 = createIcon(['M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z']);
export const Edit3 = createIcon(['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z']);
export const Trash2 = createIcon(['M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2', 'M10 11v6', 'M14 11v6']);
export const Eye = createIcon(['M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z']);
export const Phone = createIcon(['M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z']);
export const MapPin = createIcon(['M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z', 'M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z']);
export const Plus = createIcon(['M12 5v14', 'M5 12h14']);
export const Check = createIcon(['M20 6 9 17l-5-5']);
export const CreditCard = createIcon(['M2 5h20v14H2z', 'M2 10h20']);
export const Save = createIcon(['M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z', 'M17 21v-8H7v8', 'M7 3v5h8']);
`;

/**
 * Proxy /api/* requests to the backend server on port 5000
 */
function proxyApiRequest(req, res) {
  const options = {
    hostname: API_HOST,
    port: API_PORT,
    path: req.url,
    method: req.method,
    headers: req.headers
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        message: `Backend API server on port ${API_PORT} is starting up (${err.message}).`
      })
    );
  });

  req.pipe(proxyReq, { end: true });
}

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsed.pathname;

  if (pathname.startsWith('/api')) {
    return proxyApiRequest(req, res);
  }

  // Virtual ES modules
  if (pathname === '/@modules/react.js') {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    return res.end(REACT_MODULE_CODE);
  }
  if (pathname === '/@modules/react-dom.js') {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    return res.end(REACT_DOM_MODULE_CODE);
  }
  if (pathname === '/@modules/react-router-dom.js') {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    return res.end(REACT_ROUTER_MODULE_CODE);
  }
  if (pathname === '/@modules/lucide-react.js') {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    return res.end(LUCIDE_MODULE_CODE);
  }

  // Serve CSS
  if (pathname === '/src/index.css') {
    const cssPath = path.join(CLIENT_ROOT, 'src', 'index.css');
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    return res.end(fs.readFileSync(cssPath, 'utf8'));
  }

  // Serve & compile /src/**/*.jsx and /src/**/*.js
  if (pathname.startsWith('/src/')) {
    let relPath = pathname;
    let diskPath = path.join(CLIENT_ROOT, relPath);
    if (!fs.existsSync(diskPath)) {
      if (fs.existsSync(diskPath + '.jsx')) {
        relPath += '.jsx';
        diskPath += '.jsx';
      } else if (fs.existsSync(diskPath + '.js')) {
        relPath += '.js';
        diskPath += '.js';
      }
    }

    if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
      try {
        const raw = fs.readFileSync(diskPath, 'utf8');
        const compiled = transformJsxModule(raw, relPath);
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        return res.end(compiled);
      } catch (err) {
        console.error(`[JSX Compile Error in ${relPath}]:`, err);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        return res.end(`console.error(${JSON.stringify(err.message)});`);
      }
    }
  }

  // Default SPA fallback -> index.html with stylesheet link injected
  const indexHtmlPath = path.join(CLIENT_ROOT, 'index.html');
  let html = fs.readFileSync(indexHtmlPath, 'utf8');
  if (!html.includes('/src/index.css')) {
    html = html.replace('</head>', '  <link rel="stylesheet" href="/src/index.css" />\n  </head>');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
});

if (require.main === module) {
  if (process.argv.includes('--check')) {
    function walk(dir) {
      let results = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) results.push(...walk(full));
        else if (/\.(jsx|js)$/.test(entry.name)) results.push(full);
      }
      return results;
    }
    const files = walk(path.join(CLIENT_ROOT, 'src'));
    for (const f of files) {
      const rel = '/' + path.relative(CLIENT_ROOT, f).split(path.sep).join('/');
      const raw = fs.readFileSync(f, 'utf8');
      const compiled = transformJsxModule(raw, rel);
      const bodyOnly = compiled
        .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '')
        .replace(/\bexport\s+default\s+function\b/g, 'function')
        .replace(/\bexport\s+default\b/g, 'const __default =')
        .replace(/\bexport\s+function\b/g, 'function')
        .replace(/\bexport\s+const\b/g, 'const');
      new Function(bodyOnly);
      console.log('[JSX OK]', rel);
    }
    console.log(`All ${files.length} React modules compiled and verified!`);
    process.exit(0);
  }

  server.listen(PORT, () => {
    console.log(`============================================================`);
    console.log(` AutoCare Pro React Frontend running on http://localhost:${PORT}`);
    console.log(` API Proxy forwarding /api -> http://localhost:${API_PORT}`);
    console.log(`============================================================`);
  });
}

module.exports = { transformJsxModule };
