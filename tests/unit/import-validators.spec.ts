import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Enhanced import validation schemas
const enquiryImportSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  contactPerson: z.string().min(1, 'Contact person is required'),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be exactly 10 digits'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  enquiryMode: z.enum(['phone', 'email', 'website', 'walk-in', 'referral'], {
    errorMap: () => ({ message: 'Invalid enquiry mode' })
  }),
  expectedBudget: z.string().optional().refine(
    (val) => !val || !isNaN(Number(val)), 
    'Budget must be a valid number'
  ),
  pinCode: z.string().regex(/^\d{6}$/, 'PIN code must be exactly 6 digits').optional().or(z.literal('')),
  state: z.string().min(1, 'State is required').optional().or(z.literal('')),
  city: z.string().min(1, 'City is required').optional().or(z.literal('')),
  serviceCategories: z.string().min(1, 'At least one service category is required')
});

const servicePartnerImportSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  contactPerson: z.string().min(1, 'Contact person is required'),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be exactly 10 digits'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  state: z.string().min(1, 'State is required'),
  city: z.string().min(1, 'City is required'),
  pinCode: z.string().regex(/^\d{6}$/, 'PIN code must be exactly 6 digits'),
  serviceCategories: z.string().min(1, 'Service categories are required'),
  rating: z.string().optional().refine(
    (val) => !val || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 5),
    'Rating must be between 0 and 5'
  )
});

const clientImportSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  contactPerson: z.string().min(1, 'Contact person is required'),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be exactly 10 digits'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  gstNumber: z.string().optional().refine(
    (val) => !val || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(val),
    'Invalid GST number format'
  ),
  billingType: z.enum(['contract', 'one-time'], {
    errorMap: () => ({ message: 'Billing type must be contract or one-time' })
  }),
  billingCycle: z.enum(['monthly', 'quarterly'], {
    errorMap: () => ({ message: 'Billing cycle must be monthly or quarterly' })
  }),
  agreementSigned: z.string().optional().refine(
    (val) => !val || ['true', 'false', 'yes', 'no'].includes(val.toLowerCase()),
    'Agreement signed must be true/false or yes/no'
  )
});

// Test data samples
const validEnquiryData = {
  companyName: 'Test Company',
  contactPerson: 'John Doe',
  phone: '9876543210',
  email: 'john@test.com',
  enquiryMode: 'phone',
  expectedBudget: '50000',
  pinCode: '560001',
  state: 'Karnataka',
  city: 'Bangalore',
  serviceCategories: 'Cleaning,Maintenance'
};

const invalidEnquiryData = {
  companyName: '',
  contactPerson: 'John Doe',
  phone: '987654321', // Invalid - 9 digits
  email: 'invalid-email',
  enquiryMode: 'invalid-mode',
  expectedBudget: 'not-a-number',
  pinCode: '56001', // Invalid - 5 digits
  serviceCategories: ''
};

describe('Import Data Validation', () => {
  describe('Enquiry Import Validation', () => {
    it('should validate correct enquiry data', () => {
      const result = enquiryImportSchema.safeParse(validEnquiryData);
      expect(result.success).toBe(true);
    });

    it('should reject invalid enquiry data', () => {
      const result = enquiryImportSchema.safeParse(invalidEnquiryData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        const errors = result.error.issues.map(issue => issue.message);
        expect(errors).toContain('Company name is required');
        expect(errors).toContain('Phone must be exactly 10 digits');
        expect(errors).toContain('Invalid email format');
        expect(errors).toContain('Invalid enquiry mode');
        expect(errors).toContain('At least one service category is required');
      }
    });

    it('should handle edge cases gracefully', () => {
      const edgeCaseData = {
        ...validEnquiryData,
        email: '', // Empty email should be allowed
        expectedBudget: '', // Empty budget should be allowed
        pinCode: '', // Empty PIN code should be allowed
      };

      const result = enquiryImportSchema.safeParse(edgeCaseData);
      expect(result.success).toBe(true);
    });
  });

  describe('Service Partner Import Validation', () => {
    it('should validate correct partner data', () => {
      const validPartnerData = {
        companyName: 'Partner LLC',
        contactPerson: 'Jane Smith',
        phone: '9876543210',
        email: 'jane@partner.com',
        state: 'Karnataka',
        city: 'Bangalore',
        pinCode: '560001',
        serviceCategories: 'HVAC,Plumbing',
        rating: '4.5'
      };

      const result = servicePartnerImportSchema.safeParse(validPartnerData);
      expect(result.success).toBe(true);
    });

    it('should reject invalid partner data', () => {
      const invalidPartnerData = {
        companyName: '',
        contactPerson: '',
        phone: '12345', // Invalid phone
        email: 'not-an-email',
        state: '',
        city: '',
        pinCode: 'ABCDEF', // Invalid PIN
        serviceCategories: '',
        rating: '10' // Rating out of range
      };

      const result = servicePartnerImportSchema.safeParse(invalidPartnerData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        const errors = result.error.issues.map(issue => issue.message);
        expect(errors.length).toBeGreaterThan(5); // Multiple validation errors
      }
    });
  });

  describe('Client Import Validation', () => {
    it('should validate correct client data', () => {
      const validClientData = {
        companyName: 'Client Corp',
        contactPerson: 'Bob Johnson',
        phone: '9876543210',
        email: 'bob@client.com',
        gstNumber: '29AALCT8092M1ZB',
        billingType: 'contract',
        billingCycle: 'monthly',
        agreementSigned: 'true'
      };

      const result = clientImportSchema.safeParse(validClientData);
      expect(result.success).toBe(true);
    });

    it('should validate GST number format', () => {
      const invalidGstData = {
        companyName: 'Client Corp',
        contactPerson: 'Bob Johnson',
        phone: '9876543210',
        email: 'bob@client.com',
        gstNumber: 'INVALID-GST',
        billingType: 'contract',
        billingCycle: 'monthly',
        agreementSigned: 'yes'
      };

      const result = clientImportSchema.safeParse(invalidGstData);
      expect(result.success).toBe(false);
    });
  });

  describe('Bulk Import Processing', () => {
    it('should process mixed valid/invalid data', () => {
      const mixedData = [validEnquiryData, invalidEnquiryData];
      
      const results = mixedData.map(data => ({
        data,
        validation: enquiryImportSchema.safeParse(data)
      }));

      const validRecords = results.filter(r => r.validation.success);
      const invalidRecords = results.filter(r => !r.validation.success);

      expect(validRecords.length).toBe(1);
      expect(invalidRecords.length).toBe(1);

      // Should provide detailed error messages for invalid records
      invalidRecords.forEach(record => {
        if (!record.validation.success) {
          expect(record.validation.error.issues.length).toBeGreaterThan(0);
        }
      });
    });

    it('should generate user-friendly error messages', () => {
      const result = enquiryImportSchema.safeParse({
        companyName: '',
        contactPerson: '',
        phone: '123',
        email: 'bad-email',
        enquiryMode: 'invalid',
        serviceCategories: ''
      });

      expect(result.success).toBe(false);
      
      if (!result.success) {
        const errorMap = new Map();
        result.error.issues.forEach(issue => {
          errorMap.set(issue.path.join('.'), issue.message);
        });

        expect(errorMap.get('companyName')).toBe('Company name is required');
        expect(errorMap.get('contactPerson')).toBe('Contact person is required');
        expect(errorMap.get('phone')).toBe('Phone must be exactly 10 digits');
        expect(errorMap.get('email')).toBe('Invalid email format');
        expect(errorMap.get('enquiryMode')).toBe('Invalid enquiry mode');
        expect(errorMap.get('serviceCategories')).toBe('At least one service category is required');
      }
    });
  });
});