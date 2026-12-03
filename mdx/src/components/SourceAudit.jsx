import { useState } from 'react';
import Audit from '../../supplements/compact-realization.md';

export default function SourceAudit() {
  const [open, setOpen] = useState(false);
  return (
    <details id="compact-realization-audit" className="source-audit" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Source audit for Theorem 7.9 (中文)</summary>
      {open && <div lang="zh-CN"><Audit /></div>}
    </details>
  );
}
