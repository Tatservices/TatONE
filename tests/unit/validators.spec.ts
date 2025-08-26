import { describe, it, expect } from 'vitest';

const v = {
  email: (s: string) => /\S+@\S+\.\S+/.test(s),
  mobile: (s: string) => /^\d{10}$/.test(s),
  pin:    (s: string) => /^\d{6}$/.test(s),
  number: (s: any)    => s !== '' && !isNaN(Number(s)),
};

describe('validators', () => {
  it('email/mobile/pin/budget', () => {
    expect(v.email('a@b.com')).toBe(true);
    expect(v.mobile('9876543210')).toBe(true);
    expect(v.pin('560085')).toBe(true);
    expect(v.number('1500')).toBe(true);

    expect(v.email('foo')).toBe(false);
    expect(v.mobile('12345')).toBe(false);
    expect(v.pin('5600a1')).toBe(false);
    expect(v.number('')).toBe(false);
  });
});
