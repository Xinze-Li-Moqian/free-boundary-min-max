import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { revealPlace } from '../pages/places.js';
import { CopyContext, CurrentObject, useContentId } from './ContentScope.jsx';
import {paperHref} from '../paperHref.js';
import { getObject, hasObject, objectInfo, relativeObjectId } from '../paperObjects.js';
import { ManuscriptLink } from './ManuscriptLink.jsx';
import { ObjectContents } from './PaperObjects.jsx';
import { LeanSource } from './NotationIndex.jsx';
import { UsedIn } from './UsedIn.jsx';
import './reading-card.css';
import './equation.css';

const Reading = createContext(null);
// The object a surrounding link opens, or '' for a link to a place. A reference inside a link
// to the same object is its text; inside any other link it is a nested link.
export const EnclosingLink = createContext(null);
const NextLayer = createContext(0);

export function Ref({to, children, ...props}) {
  const target = relativeObjectId(useContext(CurrentObject), to);
  if (target.includes(':') && !hasObject(target)) {
    // Less frequently used dependencies open in the full source reader.
    const paper = target.slice(0, target.indexOf(':'));
    return <ManuscriptLink href={paperHref(paper) + '#/o/' + encodeURIComponent(to)}
      appearance={props.appearance}>{children ?? 'View in source'}</ManuscriptLink>;
  }
  return <ObjectRef to={target} {...props}>{children}</ObjectRef>;
}

// A reference inside another reference, such as a symbol inside a linked formula, cannot be a
// nested link. It is a span with a link's role, and it keeps the click for itself: the innermost
// reference under the pointer is the one that opens.
function NestedLink({ appearance = 'plain', href, onClick, ...props }) {
  return <span {...props} role="link" tabIndex={0} data-link-appearance={appearance}
    onClick={e => { e.stopPropagation(); onClick(e); }}
    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.click(); } }} />;
}

// What a reference shows when no text is written: its label (the default), its name inside a
// sentence, its number, or its symbol.
function ViewOf({ to, view = 'label', label, meta }) {
  if (view === 'symbol') {
    const html = objectInfo(to.split('#')[0]).symbol;
    if (!html) throw Error('No symbol view for ' + to);
    return <span className="ref-symbol" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  if (view === 'name') return meta.term ?? label;
  if (view === 'number') return meta.kind === 'Equation' ? `(${meta.number})` : meta.number;
  if (view === 'label') return label;
  throw Error('Unknown reference view: ' + view);
}

function ObjectRef({ to, children, place, appearance, navigate = false, diagram = false, symbol = false, formula, operandPreview, view, self = false }) {
  const enclosing = useContext(EnclosingLink);
  const { label, meta } = getObject(to);
  const content = children ?? <ViewOf to={to} view={view} label={label} meta={meta} />;
  // A part or the proof of an object is the same object for this purpose.
  if (self || (enclosing !== null && enclosing.split('#')[0] === to.split('#')[0])) return content;
  return <LiveRef to={to} place={place} appearance={appearance} navigate={navigate} diagram={diagram} symbol={symbol}
    formula={formula} operandPreview={operandPreview} nested={enclosing !== null}
    equation={meta.kind === 'Equation' && view === 'number'}>
    <EnclosingLink.Provider value={to}>{content}</EnclosingLink.Provider>
  </LiveRef>;
}

function LiveRef({ to, children, place, appearance, navigate, diagram, symbol, equation, formula, operandPreview, nested }) {
  const { layers, request, cancelHover } = useContext(Reading);
  const depth = useContext(NextLayer);
  const id = useId();
  const sourceId = useContentId(place);
  const { href, label, meta } = getObject(to);
  const symbolLabel = typeof symbol === 'string' ? symbol + ', ' + label : label;
  const expanded = layers[depth]?.id === id;
  const Link = nested ? NestedLink : ManuscriptLink;
  return <Link appearance={appearance} id={sourceId} href={href} data-object={to} className={formula ? 'result-ref formula-link '+formula : equation ? 'result-ref equation-ref' : 'result-ref'}
    data-object-role={symbol ? meta.role : undefined}
    aria-label={diagram || symbol || equation ? symbolLabel : undefined} aria-haspopup="dialog" aria-expanded={expanded}
    aria-controls={expanded ? id : undefined}
    onFocus={e => {
      const anchor = e.currentTarget;
      const onDemandDefinition = meta.kind === 'Definition' && !meta.number;
      if ((equation || meta.kind === 'Concept' || onDemandDefinition) && anchor.matches(':focus-visible') && !anchor.hasAttribute('data-restoring')) {
        request({ id, to, anchor, operandPreview }, depth, false, true);
      }
    }}
    onPointerEnter={e => { if (e.pointerType === 'mouse') request({ id, to, anchor: e.currentTarget, operandPreview }, depth, false); }}
    onPointerLeave={cancelHover}
    onClick={e => {
      if (navigate || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      request({ id, to, anchor: e.currentTarget, operandPreview }, depth, true);
    }}>{children}</Link>;
}

function restoreAnchor(anchor) {
  if (!anchor.isConnected) return;
  anchor.setAttribute('data-restoring', '');
  anchor.focus({ preventScroll: true });
  anchor.removeAttribute('data-restoring');
}

function ReadingLayer({ layer, depth, covered, trim, pin, openSource }) {
  const { id, to, anchor, pinned, focusOnOpen } = layer;
  const object = getObject(to);
  const { label, href, part, meta } = object;
  const inFreeBoundary = object.id.startsWith('free-boundary-min-max:');
  const panel = useRef(null), closeButton = useRef(null);
  const content = useRef(null), toolbar = useRef(null);
  const resizeTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(resizeTimer.current), []);

  const prepareResize = event => {
    const fold = event.target.closest('summary')?.parentElement;
    if (!fold) return;
    const node = event.currentTarget;
    window.clearTimeout(resizeTimer.current);
    const proof = fold.matches('.reading-disclosure[data-part="proof"], .statement-proof');
    node.toggleAttribute('data-resizing-proof', proof);
    if (proof) {
      // Resolve the starting size before the native summary toggles its details.
      node.getBoundingClientRect();
      // Let the width settle and the rewrapped content finish its height transition.
      resizeTimer.current = window.setTimeout(() => node.removeAttribute('data-resizing-proof'), 500);
    }
  };

  useLayoutEffect(() => {
    const node = panel.current;
    const measure = () => {
      node.style.setProperty('--content-height', content.current.getBoundingClientRect().height + 'px');
      node.style.setProperty('--toolbar-height', toolbar.current.getBoundingClientRect().height + 'px');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content.current);
    observer.observe(toolbar.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const node = panel.current;
    const parentPage = anchor.closest('.reading-page');
    const position = () => {
      const r = anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const parent = parentPage?.getBoundingClientRect();
      const clipped = r.bottom <= Math.max(0, parent?.top ?? 0) || r.top >= Math.min(vh, parent?.bottom ?? vh);
      if (!anchor.isConnected || !anchor.getClientRects().length || (clipped && !(pinned && parent))) {
        trim(depth);
        return;
      }
      // A pinned child stays readable when its parent's scroller or disclosures change size.
      const anchorTop = Math.max(parent?.top ?? 0, Math.min(r.top, parent?.bottom ?? vh));
      const anchorBottom = Math.min(parent?.bottom ?? vh, Math.max(r.bottom, parent?.top ?? 0));
      const margin = 8, below = vh - anchorBottom;
      // Choose the side from the available space, so unfolding a proof cannot flip the card.
      const leftRoom = r.left - margin, rightRoom = vw - r.right - margin;
      const sideRoom = Math.max(leftRoom, rightRoom);
      const compactWidth = 30 * parseFloat(getComputedStyle(document.documentElement).fontSize);
      const beside = depth > 0 && sideRoom >= compactWidth;
      const above = !beside && anchorTop > below;
      node.style.setProperty('--anchor-width', (beside ? sideRoom : vw - 2 * margin) + 'px');
      node.style.setProperty('--anchor-room', Math.max(120, (beside ? vh : Math.max(below, anchorTop)) - 2 * margin) + 'px');
      const { width, height } = node.getBoundingClientRect();
      let left = r.left, top = anchorBottom;
      if (beside) {
        left = rightRoom >= leftRoom ? r.right : r.left - width;
        top = anchorTop - margin;
      } else if (above) {
        top = anchorTop - height;
      }
      node.style.left = Math.max(margin, Math.min(left, vw - width - margin)) + 'px';
      node.style.top = Math.max(margin, Math.min(top, vh - height - margin)) + 'px';
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(node);
    observer.observe(anchor);
    if (parentPage) observer.observe(parentPage);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [anchor, depth, pinned, trim]);

  useLayoutEffect(() => {
    if (focusOnOpen) closeButton.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);

  const close = () => {
    trim(depth);
    requestAnimationFrame(() => { restoreAnchor(anchor); });
  };
  return <NextLayer.Provider value={depth + 1}>
    <aside ref={panel} id={id} role="dialog" aria-label={label} className="reading-card"
      data-kind={meta.kind} data-depth={depth} data-covered={covered || undefined}
      onClickCapture={prepareResize}
      onPointerDownCapture={() => pin(depth)}
      onKeyDown={e => { if (e.key === 'Tab') pin(depth); }}>
      <div className="reading-toolbar" ref={toolbar}>
        {depth > 0 && <button type="button" onClick={close} aria-label="Back to previous reference" title="Back to previous reference">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m14.5 5-7 7 7 7" /></svg>
        </button>}
        {!inFreeBoundary && <a href={href} onClick={openSource} aria-label="Show passage in chapter" title="Show passage in chapter">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 6.5C9.4 4.7 6.2 4.2 2.5 5v13c3.7-.8 6.9-.3 9.5 1.5 2.6-1.8 5.8-2.3 9.5-1.5V5c-3.7-.8-6.9-.3-9.5 1.5Zm0 0v13" />
          </svg>
        </a>}
        <button ref={closeButton} type="button" className="reading-close" onClick={close} aria-label="Close reference" title="Close reference">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6.5 6.5 11 11m0-11-11 11" /></svg>
        </button>
      </div>
      <div className="reading-page note-body" data-part={part} tabIndex="0" aria-label={label}>
        <div className="reading-content" ref={content}><CurrentObject.Provider value={object.id}><ObjectContents object={object} operandPreview={layer.operandPreview} /></CurrentObject.Provider>
          {(object.part === 'body' || object.part === 'statement') && <UsedIn object={object} />}
          {inFreeBoundary && <a className="reading-source" href={href} onClick={openSource}>Open in Free Boundary</a>}
          {(object.part === 'body' || object.part === 'statement') && <LeanSource id={object.id} />}
        </div>
      </div>
    </aside>
  </NextLayer.Provider>;
}

export function ReadingProvider({ children }) {
  const [layers, setLayers] = useState([]);
  const hoverTimer = useRef(), leaveTimer = useRef();
  const cancelHover = useCallback(() => window.clearTimeout(hoverTimer.current), []);
  const trim = useCallback(depth => {
    cancelHover();
    setLayers(previous => previous.length > depth ? previous.slice(0, depth) : previous);
  }, [cancelHover]);
  const request = (next, depth, activate, focus = false) => {
    cancelHover();
    const ancestor = layers.slice(0, depth).findIndex(item => item.to === next.to);
    if (ancestor >= 0) {
      if (activate) {
        trim(ancestor + 1);
        requestAnimationFrame(() => document.getElementById(layers[ancestor].id)?.querySelector('.reading-close')?.focus({ preventScroll: true }));
      }
      return;
    }
    const open = () => {
      if (!next.anchor.isConnected || (!activate && !focus && !next.anchor.matches(':hover'))) return;
      setLayers(previous => {
        if (depth > previous.length) return previous;
        const current = previous[depth];
        if (current?.id === next.id && (!activate || current.focusOnOpen)) return previous;
        if (!activate && depth === 0 && current?.pinned) return previous;
        return [...previous.slice(0, depth), { ...next, pinned: activate, focusOnOpen: activate, focus }];
      });
    };
    if (activate || focus) open();
    else hoverTimer.current = window.setTimeout(open, 200);
  };
  const pin = depth => setLayers(previous => previous[depth]?.pinned ? previous :
    previous.map((item, i) => i === depth ? { ...item, pinned: true } : item));

  const visible = layers.length > 0;
  useEffect(() => {
    if (!visible) return;
    // Portals are siblings in the DOM. Retain the entire path to the deepest active surface.
    const checkPointer = e => {
      if (e.pointerType !== 'mouse') return;
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = window.setTimeout(() => {
        setLayers(previous => {
          for (let i = previous.length - 1; i >= 0; i--) {
            const { id, anchor, pinned } = previous[i];
            const panel = document.getElementById(id);
            if (pinned || anchor.matches(':hover') || panel?.matches(':hover') ||
                panel?.contains(document.activeElement) || anchor.matches(':focus-visible')) {
              return i + 1 === previous.length ? previous : previous.slice(0, i + 1);
            }
          }
          return previous.length ? [] : previous;
        });
      }, 220);
    };
    const outside = e => {
      if (!e.target.closest('.reading-card, .result-ref')) trim(0);
    };
    const focusChanged = () => {
      setLayers(previous => {
        const lost = previous.findIndex(item => item.focus && !item.pinned && !item.anchor.matches(':focus-visible') &&
          !previous.some(layer => document.getElementById(layer.id)?.contains(document.activeElement)));
        return lost < 0 ? previous : previous.slice(0, lost);
      });
    };
    const navigate = () => trim(0);
    document.addEventListener('focusin', focusChanged);
    document.addEventListener('pointerover', checkPointer, true);
    document.addEventListener('pointerout', checkPointer, true);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('hashchange', navigate);
    return () => {
      window.clearTimeout(leaveTimer.current);
      document.removeEventListener('focusin', focusChanged);
      document.removeEventListener('pointerover', checkPointer, true);
      document.removeEventListener('pointerout', checkPointer, true);
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('hashchange', navigate);
    };
  }, [visible, trim]);
  useEffect(() => cancelHover, [cancelHover]);
  useEffect(() => {
    if (!layers.length) return;
    const escape = e => {
      if (e.key !== 'Escape') return;
      const last = layers.at(-1);
      const restore = document.getElementById(last.id)?.contains(document.activeElement);
      trim(layers.length - 1);
      if (restore) requestAnimationFrame(() => restoreAnchor(last.anchor));
    };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [layers, trim]);

  const openSource = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    trim(0);
    if (!e.currentTarget.getAttribute('href').startsWith('#')) return;
    e.preventDefault();
    const hash = e.currentTarget.hash;
    if (hash !== window.location.hash) window.location.hash = hash;
    else revealPlace(hash.split('/').at(-1));
  };
  return <Reading.Provider value={{ layers, request, cancelHover }}>
    {children}
    {visible && createPortal(<CopyContext.Provider value={true}>
      {layers.map((layer, depth) => <ReadingLayer key={layer.id} layer={layer} depth={depth}
        covered={depth < layers.length - 1} trim={trim} pin={pin} openSource={openSource} />)}
    </CopyContext.Provider>, document.body)}
  </Reading.Provider>;
}
