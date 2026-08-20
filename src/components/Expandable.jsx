import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Expandable({ label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-border pt-3 mt-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full text-sm font-medium text-navy-deep"
      >
        {label}
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="mt-3 text-sm text-muted leading-relaxed">{children}</div>}
    </div>
  );
}
