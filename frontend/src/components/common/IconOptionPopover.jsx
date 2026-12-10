import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';

const SvgIcon = ({ svg }) => (
  <span 
    className="inline-flex items-center justify-center" 
    style={{ width: '100%', height: '100%' }}
    dangerouslySetInnerHTML={{ __html: svg || '' }} 
  />
);

export default function IconOptionPopover({ label, options, selectedId, onSelect }) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => options.find((o) => o.id === selectedId), [options, selectedId]);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 8 + window.scrollY, left: rect.left + window.scrollX });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => {
      if (!popoverRef.current || !triggerRef.current) return;
      const target = e.target;
      if (!popoverRef.current.contains(target) && !triggerRef.current.contains(target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick, true);
    document.addEventListener('keydown', onEsc, true);
    return () => {
      document.removeEventListener('mousedown', onDocClick, true);
      document.removeEventListener('keydown', onEsc, true);
    };
  }, [open]);

  return (
    <>
      <div ref={triggerRef} className="inline-block w-full">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full rounded-xl border border-gray-200 bg-white p-5 text-center hover:border-gray-300 transition-colors"
        >
          <div className="flex items-center justify-start gap-5">
            <div className="flex items-center justify-center overflow-hidden" style={{ width: '24px', height: '24px' }}>
              <SvgIcon svg={selected?.icon} />
            </div>
            <span className="text-base font-medium text-gray-800">{selected?.label || 'Select'}</span>
          </div>
        </button>
      </div>

      {open && ReactDOM.createPortal(
        <div
          ref={popoverRef}
          className="absolute z-[10000]"
          style={{ top: pos.top, left: pos.left }}
        >
          <div className="max-h-[300px] overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl">
            <div className="p-3 w-[360px]">
              <div className="flex flex-col gap-2">
                <p className="text-xs text-gray-500 mb-1">
                  {label}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {options.map((opt) => (
                    <div
                      key={opt.id}
                      className={`rounded-[6px] border flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-colors ${
                        opt.id === selectedId
                          ? 'bg-green-500'
                          : 'border border-[#e6e6e6] hover:border-gray-300'
                      }`}
                      onClick={() => {
                        onSelect(opt.id);
                        setOpen(false);
                      }}
                    >
                      <div className="flex flex-col items-center justify-center gap-1 w-full h-full">
                        <div className="w-full h-[50px] flex items-center justify-center overflow-hidden">
                          <SvgIcon svg={opt.icon} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
