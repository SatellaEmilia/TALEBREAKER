"use client";

import { useId } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Select } from 'radix-ui';

function renderOption({ value, label }) {
  return <Select.Item key={value} value={String(value)} className="game-select-option">
    <Select.ItemText>{label}</Select.ItemText>
    <Select.ItemIndicator className="game-select-check">
      <Check size={15} strokeWidth={2.5} aria-hidden="true" />
    </Select.ItemIndicator>
  </Select.Item>;
}

export default function GameSelect({ id, name, value, defaultValue, onValueChange, disabled, options, className, 'aria-label': ariaLabel }) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;

  return <Select.Root name={name} value={value == null ? undefined : String(value)} defaultValue={defaultValue == null ? undefined : String(defaultValue)} onValueChange={onValueChange} disabled={disabled}>
    <Select.Trigger id={triggerId} aria-label={ariaLabel} className={className ? `game-select-trigger ${className}` : 'game-select-trigger'}>
      <span className="game-select-value"><Select.Value /></span>
      <Select.Icon asChild>
        <span className="game-select-arrow" aria-hidden="true"><ChevronDown size={16} strokeWidth={2.5} /></span>
      </Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Content position="popper" align="start" sideOffset={5} collisionPadding={10} className="game-select-panel" aria-label={ariaLabel} aria-labelledby={ariaLabel ? undefined : triggerId}>
        <Select.ScrollUpButton className="game-select-scroll"><ChevronUp size={15} aria-hidden="true" /></Select.ScrollUpButton>
        <Select.Viewport className="game-select-viewport">
          {options.map(option => option.options ? <Select.Group key={option.label} className="game-select-group">
            <Select.Label className="game-select-group-label">{option.label}</Select.Label>
            {option.options.map(renderOption)}
          </Select.Group> : renderOption(option))}
        </Select.Viewport>
        <Select.ScrollDownButton className="game-select-scroll"><ChevronDown size={15} aria-hidden="true" /></Select.ScrollDownButton>
      </Select.Content>
    </Select.Portal>
  </Select.Root>;
}
