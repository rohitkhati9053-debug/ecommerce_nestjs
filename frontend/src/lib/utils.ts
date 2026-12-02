export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value);
export const cn = (...values: Array<string | false | null | undefined>) =>
  values.filter(Boolean).join(' ');
