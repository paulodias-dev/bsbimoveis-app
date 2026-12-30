import { Controller, useFormContext, type FieldPath } from 'react-hook-form';
import { TextField } from '@/components/ui/TextField';
import { formatCurrencyInputBR } from '@/utils/brCurrency';
import { formatPostalCodeBR } from '@/utils/brMasks';
import type { PropertyFormValues } from './schema';

interface FormTextFieldProps {
  name: FieldPath<PropertyFormValues>;
  label: string;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  numberOfLines?: number;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  currency?: boolean;
  postalCode?: boolean;
  onBlurValue?: (value: string) => void;
}

export function FormTextField({
  name,
  label,
  placeholder,
  hint,
  multiline,
  numberOfLines,
  keyboardType,
  autoCapitalize,
  currency = false,
  postalCode = false,
  onBlurValue,
}: FormTextFieldProps) {
  const { control } = useFormContext<PropertyFormValues>();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
        <TextField
          label={label}
          value={
            currency
              ? formatCurrencyInputBR(typeof value === 'string' ? value : '')
              : postalCode
                ? formatPostalCodeBR(typeof value === 'string' ? value : '')
              : typeof value === 'string'
                ? value
                : ''
          }
          placeholder={placeholder}
          hint={hint}
          error={error?.message}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={multiline ? { minHeight: 120, paddingTop: 14 } : undefined}
          onChangeText={(nextValue) =>
            onChange(
              currency
                ? formatCurrencyInputBR(nextValue)
                : postalCode
                  ? formatPostalCodeBR(nextValue)
                  : nextValue,
            )
          }
          onBlur={() => {
            onBlur();
            onBlurValue?.(typeof value === 'string' ? value : '');
          }}
        />
      )}
    />
  );
}
