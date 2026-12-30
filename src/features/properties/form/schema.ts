import { z } from 'zod';
import type { Property, PropertyPurpose } from '@/types/api';
import { formatCurrencyValueBR, parseCurrencyValueBR } from '../../../utils/brCurrency.ts';

const numberText = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === '' ||
      (/^\d+(?:[.,]\d{1,2})?$/.test(value) && Number(value.replace(',', '.')) <= 9999999999.99),
    {
      message: 'Informe um número válido.',
    },
  );

const nonNegativeNumberText = numberText.refine(
  (value) => value === '' || Number(value.replace(',', '.')) >= 0,
  { message: 'O valor não pode ser negativo.' },
);

const moneyText = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (value === '') return true;
      const parsed = parseCurrencyValueBR(value);
      return parsed !== null && parsed >= 0 && parsed <= 9999999999.99;
    },
    { message: 'Informe um valor monetário válido.' },
  );

const nonNegativeMoneyText = moneyText.refine(
  (value) => value === '' || (parseCurrencyValueBR(value) ?? -1) >= 0,
  { message: 'O valor não pode ser negativo.' },
);

const integerText = nonNegativeNumberText.refine(
  (value) => value === '' || (/^\d+$/.test(value) && Number(value) <= 255),
  { message: 'Informe um inteiro de 0 a 255.' },
);

const positiveMoneyText = z
  .string()
  .trim()
  .refine((value) => (parseCurrencyValueBR(value) ?? 0) > 0, {
    message: 'Informe um valor maior que zero.',
  });

export const propertyPurposeSchema = z.enum(['sale', 'rent', 'seasonal']);

export const detailsStepSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(8, 'Informe ao menos 8 caracteres.')
      .max(160, 'Use até 160 caracteres.'),
    description: z.string().trim().max(5000, 'Use até 5.000 caracteres.'),
    category_id: z
      .string()
      .trim()
      .regex(/^[1-9]\d*$/, 'Selecione a categoria do imóvel.'),
    purpose: propertyPurposeSchema,
    price_sale: nonNegativeMoneyText,
    price_rent: nonNegativeMoneyText,
    price_seasonal_daily: nonNegativeMoneyText,
    area_useful: nonNegativeNumberText,
    area_total: nonNegativeNumberText,
    iptu: nonNegativeMoneyText,
    condo_fee: nonNegativeMoneyText,
    bedrooms: integerText,
    bathrooms: integerText,
    parking_spaces: integerText,
  })
  .superRefine((values, context) => {
    for (const field of ['area_useful', 'area_total'] as const) {
      const value = nullableNumber(values[field]);
      if (value !== null && (value > 99999999.99 || (field.startsWith('area') && value <= 0)))
        context.addIssue({
          code: 'custom',
          path: [field],
          message: 'Confira o valor. A área deve ser positiva e o máximo é 99.999.999,99.',
        });
    }
    for (const field of ['iptu', 'condo_fee'] as const) {
      const value = nullableMoney(values[field]);
      if (value !== null && value > 99999999.99)
        context.addIssue({
          code: 'custom',
          path: [field],
          message: 'Confira o valor. O máximo permitido é 99.999.999,99.',
        });
    }
    if (
      values.area_total &&
      (!values.area_useful ||
        (nullableNumber(values.area_total) ?? 0) < (nullableNumber(values.area_useful) ?? 0))
    )
      context.addIssue({
        code: 'custom',
        path: ['area_total'],
        message: 'Informe a área útil e uma área total igual ou maior.',
      });
    const priceField =
      values.purpose === 'rent'
        ? 'price_rent'
        : values.purpose === 'seasonal'
          ? 'price_seasonal_daily'
          : 'price_sale';

    const result = positiveMoneyText.safeParse(values[priceField]);
    if (!result.success) {
      context.addIssue({
        code: 'custom',
        path: [priceField],
        message: result.error.issues[0]?.message ?? 'Informe o valor do imóvel.',
      });
    }
  });

export const addressStepSchema = z.object({
  postal_code: z
    .string()
    .regex(/^\d{5}-?\d{3}$/, 'CEP inválido.')
    .transform((value) => value.replace(/\D/g, ''))
    .refine((value) => value.length === 8, 'Informe um CEP válido com 8 dígitos.'),
  address_line: z.string().trim().max(255).min(3, 'Informe o endereço.'),
  address_number: z.string().trim().max(30),
  address_complement: z.string().trim().max(120),
  neighborhood: z.string().trim().max(120).min(2, 'Informe o bairro.'),
  city: z.string().trim().max(120).min(2, 'Informe a cidade.'),
  state: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .refine((value) => /^[A-Z]{2}$/.test(value), 'Informe a UF com 2 letras.'),
  latitude: z
    .string()
    .trim()
    .refine(
      (value) =>
        value.length > 0 &&
        Number.isFinite(Number(value)) &&
        Number(value) >= -90 &&
        Number(value) <= 90,
      {
        message: 'Defina uma latitude válida no mapa.',
      },
    ),
  longitude: z
    .string()
    .trim()
    .refine(
      (value) =>
        value.length > 0 &&
        Number.isFinite(Number(value)) &&
        Number(value) >= -180 &&
        Number(value) <= 180,
      {
        message: 'Defina uma longitude válida no mapa.',
      },
    ),
});

export const amenitiesStepSchema = z.object({
  amenity_ids: z.array(z.number().int().positive()),
});

export const propertyFormSchema = detailsStepSchema
  .and(addressStepSchema)
  .and(amenitiesStepSchema)
  .superRefine((values, ctx) => {
    for (const field of ['area_useful', 'area_total'] as const)
      if (!values[field])
        ctx.addIssue({ code: 'custom', path: [field], message: 'Obrigatória para publicar.' });
  });

export interface PropertyFormValues {
  title: string;
  description: string;
  category_id: string;
  purpose: PropertyPurpose;
  price_sale: string;
  price_rent: string;
  price_seasonal_daily: string;
  area_useful: string;
  area_total: string;
  iptu: string;
  condo_fee: string;
  bedrooms: string;
  bathrooms: string;
  parking_spaces: string;
  postal_code: string;
  address_line: string;
  address_number: string;
  address_complement: string;
  neighborhood: string;
  city: string;
  state: string;
  latitude: string;
  longitude: string;
  amenity_ids: number[];
}

export const defaultPropertyFormValues: PropertyFormValues = {
  title: '',
  description: '',
  category_id: '',
  purpose: 'sale',
  price_sale: '',
  price_rent: '',
  price_seasonal_daily: '',
  area_useful: '',
  area_total: '',
  iptu: '',
  condo_fee: '',
  bedrooms: '',
  bathrooms: '',
  parking_spaces: '',
  postal_code: '',
  address_line: '',
  address_number: '',
  address_complement: '',
  neighborhood: '',
  city: '',
  state: '',
  latitude: '',
  longitude: '',
  amenity_ids: [],
};

function asText(value: number | string | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

export function propertyToFormValues(property: Property): PropertyFormValues {
  return {
    title: property.title ?? '',
    description: property.description ?? '',
    category_id: asText(property.category_id ?? property.category?.id),
    purpose: property.purpose,
    price_sale: formatCurrencyValueBR(property.price_sale),
    price_rent: formatCurrencyValueBR(property.price_rent),
    price_seasonal_daily: formatCurrencyValueBR(property.price_seasonal_daily),
    area_useful: asText(property.area_useful),
    area_total: asText(property.area_total),
    iptu: formatCurrencyValueBR(property.iptu),
    condo_fee: formatCurrencyValueBR(property.condo_fee),
    bedrooms: asText(property.bedrooms),
    bathrooms: asText(property.bathrooms),
    parking_spaces: asText(property.parking_spaces),
    postal_code: property.postal_code ?? '',
    address_line: property.address_line ?? '',
    address_number: property.address_number ?? '',
    address_complement: property.address_complement ?? '',
    neighborhood: property.neighborhood ?? '',
    city: property.city ?? '',
    state: property.state ?? '',
    latitude: asText(property.latitude),
    longitude: asText(property.longitude),
    amenity_ids: property.amenities?.map((amenity) => amenity.id) ?? [],
  };
}

export function nullableNumber(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return null;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export function nullableMoney(value: string): number | null {
  return parseCurrencyValueBR(value);
}

export function buildDetailsPayload(values: PropertyFormValues) {
  const activePrice =
    values.purpose === 'rent'
      ? {
          price_sale: null,
          price_rent: nullableMoney(values.price_rent),
          price_seasonal_daily: null,
        }
      : values.purpose === 'seasonal'
        ? {
            price_sale: null,
            price_rent: null,
            price_seasonal_daily: nullableMoney(values.price_seasonal_daily),
          }
        : {
            price_sale: nullableMoney(values.price_sale),
            price_rent: null,
            price_seasonal_daily: null,
          };

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    category_id: Number(values.category_id),
    purpose: values.purpose,
    ...activePrice,
    ...(values.area_useful.trim() ? { area_useful: nullableNumber(values.area_useful) } : {}),
    ...(values.area_total.trim() ? { area_total: nullableNumber(values.area_total) } : {}),
    iptu: nullableMoney(values.iptu),
    condo_fee: nullableMoney(values.condo_fee),
    bedrooms: nullableNumber(values.bedrooms),
    bathrooms: nullableNumber(values.bathrooms),
    parking_spaces: nullableNumber(values.parking_spaces),
  };
}

export function buildAddressPayload(values: PropertyFormValues) {
  return {
    postal_code: values.postal_code.replace(/\D/g, ''),
    address_line: values.address_line.trim(),
    address_number: values.address_number.trim() || null,
    address_complement: values.address_complement.trim() || null,
    neighborhood: values.neighborhood.trim(),
    city: values.city.trim(),
    state: values.state.trim().toUpperCase(),
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
  };
}
