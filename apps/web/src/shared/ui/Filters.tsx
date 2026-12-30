import { Button } from './Button.js';
import { SelectControl } from './Select.js';

export interface FilterInputProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'search' | 'datetime-local';
}

export function FilterInput({
  id,
  name,
  label,
  value,
  onChange,
  type = 'text',
}: FilterInputProps) {
  return (
    <div className="min-w-44 flex-1 basis-48">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export interface FilterSelectOption {
  value: string;
  label: string;
}

export interface FilterSelectProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  options: ReadonlyArray<FilterSelectOption>;
}

export function FilterSelect({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  options,
}: FilterSelectProps) {
  return (
    <div className="min-w-44 flex-1 basis-48">
      <label htmlFor={id}>{label}</label>
      <SelectControl
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SelectControl>
    </div>
  );
}

export interface FilterActionsProps {
  hasFilters: boolean;
  onClear: () => void;
  submitLabel?: string;
  clearLabel?: string;
}

export function FilterActions({
  hasFilters,
  onClear,
  submitLabel = 'Apply filters',
  clearLabel = 'Clear filters',
}: FilterActionsProps) {
  return (
    <div className="flex flex-none items-center gap-2 self-end">
      <Button type="submit" variant="primary">
        {submitLabel}
      </Button>
      {hasFilters && (
        <Button type="button" variant="ghost" onClick={onClear}>
          {clearLabel}
        </Button>
      )}
    </div>
  );
}
