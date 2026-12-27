import { useId } from 'react';
import type { CSSProperties } from 'react';

interface RangeSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  displayValue: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  displayValue,
  onChange,
  disabled = false,
}: RangeSliderProps) {
  const inputId = useId();

  const sliderStyle = {
    '--attr-min': min,
    '--attr-max': max,
    '--control-value': value,
  } as CSSProperties;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-[var(--studio-ink)] select-none"
        >
          {label}
        </label>
        <span className="font-mono-num rounded-full bg-[var(--studio-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--studio-muted)]">
          {displayValue}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={displayValue}
        style={sliderStyle}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider disabled:cursor-not-allowed disabled:opacity-40"
      />
    </div>
  );
}
