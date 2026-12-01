import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useContentId } from './ContentScope.jsx';
import './equation.css';

const equations = import.meta.glob('../equations/*.mdx', { eager: true });
const PreviewContext = createContext(null);

function getEquation(id) {
  const entry = equations['../equations/' + id + '.mdx'];
  if (!entry) throw new Error('Unknown equation: ' + id);
  return entry;
}

export function Equation({ id }) {
  const { default: Formula } = getEquation(id);
  return <div id={useContentId(id)}><Formula /></div>;
}

export function EquationRef({ id }) {
  const { meta } = getEquation(id);
  const { activeKey, tooltipId, show, leave } = useContext(PreviewContext);
  const key = useId();
  const open = event => show(id, key, event.currentTarget);

  return (
    <a href={`#/s/${meta.section}/${id}`} className="equation-ref"
      aria-label={`Equation (${meta.number})`}
      aria-describedby={activeKey === key ? tooltipId : undefined}
      onFocus={open}
      onBlur={() => leave(key)}
      onPointerEnter={event => { if (event.pointerType !== 'touch') open(event); }}
      onPointerLeave={event => {
        if (event.pointerType !== 'touch' && !event.currentTarget.matches(':focus-visible')) leave(key);
      }}
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(event);
      }}>
      ({meta.number})
    </a>
  );
}

function EquationPreview({ active, tooltipId, dismiss, keep, leave }) {
  const card = useRef(null);
  const { anchor, key, id } = active;
  const { default: Formula, meta } = getEquation(id);

  useLayoutEffect(() => {
    const node = card.current;
    const position = () => {
      const rect = anchor.getBoundingClientRect();
      const { width, height } = node.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight;
      if (rect.bottom <= 0 || rect.top >= viewportHeight || rect.right <= 0 || rect.left >= viewportWidth) {
        dismiss();
        return;
      }
      const inset = 8;
      const below = viewportHeight - rect.bottom;
      const top = below >= height + inset || below >= rect.top ? rect.bottom : rect.top - height;
      node.style.top = Math.max(inset, Math.min(top, viewportHeight - height - inset)) + 'px';
      node.style.left = Math.max(inset, Math.min(rect.left, viewportWidth - width - inset)) + 'px';
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(node);
    observer.observe(anchor);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [anchor, dismiss]);

  useEffect(() => {
    const outside = event => {
      if (!anchor.contains(event.target) && !card.current?.contains(event.target)) dismiss();
    };
    const escape = event => { if (event.key === 'Escape') dismiss(); };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('hashchange', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('hashchange', dismiss);
    };
  }, [anchor, dismiss]);

  return createPortal(
    <div ref={card} id={tooltipId} role="tooltip" className="equation-preview" data-kind="Equation"
      onPointerEnter={keep}
      onPointerLeave={() => { if (!anchor.matches(':focus-visible')) leave(key); }}>
      <div className="equation-preview-surface">
        <div className="equation-preview-heading">Equation ({meta.number})</div>
        <Formula />
      </div>
    </div>,
    document.body
  );
}

export function EquationPreviewProvider({ children }) {
  const [active, setActive] = useState(null);
  const timer = useRef();
  const tooltipId = useId();
  const keep = useCallback(() => window.clearTimeout(timer.current), []);
  const dismiss = useCallback(() => { keep(); setActive(null); }, [keep]);

  useEffect(() => keep, [keep]);

  const show = (id, key, anchor) => {
    keep();
    setActive(previous => previous?.key === key ? previous : { id, key, anchor });
  };
  const leave = key => {
    keep();
    timer.current = window.setTimeout(() => {
      setActive(previous => previous?.key === key ? null : previous);
    }, 160);
  };

  return (
    <PreviewContext.Provider value={{ activeKey: active?.key, tooltipId, show, leave }}>
      {children}
      {active && <EquationPreview active={active} tooltipId={tooltipId} dismiss={dismiss} keep={keep} leave={leave} />}
    </PreviewContext.Provider>
  );
}
