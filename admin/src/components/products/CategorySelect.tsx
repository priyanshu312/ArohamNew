import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

interface CategorySelectProps {
  category: string;
  customCategory: string;
  purpose: string;
  onCategoryChange: (cat: string) => void;
  onCustomCategoryChange: (cust: string) => void;
  onPurposeChange: (prp: string) => void;
}

const CATEGORIES = ["Yantra", "Pendant", "Vastu", "Mala", "Bracelet", "Rudraksha", "Idols", "Ring", "Gemstone", "Potli", "Other"];
const PURPOSES = ["Wealth", "Love", "Protection", "Peace", "Career", "Health", "Home Harmony", "Knowledge", "Victory", "Sacred Harmony"];

function CurvedDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <label className="block text-xs font-bold text-[#5B1F24] mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full h-10 px-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between bg-white transition-all cursor-pointer ${
          open ? "border-[#5B1F24] ring-2 ring-[#5B1F24]/10" : "border-gray-200 hover:border-[#5B1F24]/40"
        }`}
      >
        <span className="truncate text-[#3C3024]">{value}</span>
        <ChevronDown size={15} className={`text-[#5B1F24]/70 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#5B1F24]/15 rounded-2xl shadow-xl p-1.5 z-50 max-h-52 overflow-y-auto">
          {options.map((opt) => {
            const active = opt === value;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? "bg-[#5B1F24] text-white"
                    : "text-[#3C3024] hover:bg-[#FAF7F2] hover:text-[#5B1F24]"
                }`}
              >
                <span>{opt}</span>
                {active && <Check size={13} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const CategorySelect: React.FC<CategorySelectProps> = ({
  category,
  customCategory,
  purpose,
  onCategoryChange,
  onCustomCategoryChange,
  onPurposeChange,
}) => {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <CurvedDropdown
          label="Category"
          value={category}
          options={CATEGORIES}
          onChange={onCategoryChange}
        />

        <CurvedDropdown
          label="Purpose & Benefit"
          value={purpose}
          options={PURPOSES}
          onChange={onPurposeChange}
        />
      </div>

      {category === "Other" && (
        <div>
          <label className="block text-xs font-bold text-[#5B1F24] mb-1">Custom Category</label>
          <input
            type="text"
            placeholder="Enter category name"
            value={customCategory}
            onChange={(e) => onCustomCategoryChange(e.target.value)}
            className="w-full h-10 px-3.5 rounded-2xl border border-gray-200 text-xs font-medium focus:border-[#5B1F24] outline-none"
            required
          />
        </div>
      )}
    </div>
  );
};
