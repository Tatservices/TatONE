/**
 * Format number as Indian Rupee currency
 */
export const formatINR = (amount: number | string): string => {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '₹0.00';
  
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

/**
 * Format number with Indian locale thousand separators
 */
export const formatNumber = (num: number | string): string => {
  const number = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(number)) return '0';
  
  return new Intl.NumberFormat('en-IN').format(number);
};

/**
 * Format phone number (10 digits)
 */
export const formatPhoneNumber = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length !== 10) return phone;
  
  return cleaned.replace(/(\d{5})(\d{5})/, '$1 $2');
};

/**
 * Validate Indian phone number
 */
export const isValidPhoneNumber = (phone: string): boolean => {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 && /^[6-9]/.test(cleaned);
};

/**
 * Validate PIN code
 */
export const isValidPinCode = (pin: string): boolean => {
  const cleaned = pin.replace(/\D/g, '');
  return cleaned.length === 6;
};