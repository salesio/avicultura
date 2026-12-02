import { useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  title?: string;
  className?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Selecionar...',
  title = 'Selecionar opção',
  className = '',
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full px-3 py-2 rounded-xl border border-[#007a3d]/40 hover:border-[#007a3d] bg-white text-left text-sm text-stone-900 flex items-center justify-between gap-2 cursor-pointer transition ${className}`}
      >
        <span className={`truncate ${selected ? 'font-medium text-stone-900' : 'text-stone-400'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <span className="w-5 h-5 rounded-md bg-[#fcd116]/40 text-[#005c2e] flex items-center justify-center shrink-0">
          <ChevronDown className="w-3.5 h-3.5" />
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl border-t-4 sm:border-2 border-[#007a3d] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Green Header */}
            <div className="bg-[#007a3d] text-white px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-[#fcd116]">
                {title}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg bg-[#005c2e] text-white hover:text-[#fcd116] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* White list with Yellow active highlight */}
            <div className="max-h-72 overflow-y-auto divide-y divide-emerald-100 bg-white">
              {options.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-stone-400">
                  Sem opções disponíveis
                </div>
              ) : (
                options.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left text-sm flex items-center justify-between gap-2 cursor-pointer transition ${
                        isSelected
                          ? 'bg-[#fcd116] text-[#004d25] font-bold'
                          : 'bg-white text-stone-800 hover:bg-emerald-50'
                      }`}
                    >
                      <span className="leading-snug">{opt.label}</span>
                      {isSelected && <Check className="w-4 h-4 text-[#005c2e] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
