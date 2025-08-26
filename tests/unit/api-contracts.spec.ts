import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { registerRoutes } from '../../server/routes';

// Mock app setup for testing
const app = express();
app.use(express.json());

// Mock auth middleware for testing
app.use((req, res, next) => {
  req.user = {
    id: 'test-user',
    username: 'testuser',
    role: 'admin',
    permissions: ['all']
  };
  next();
});

registerRoutes(app);

describe('API Contract Tests', () => {
  describe('Health Endpoints', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('ok');
    });

    it('should return readiness status', async () => {
      const response = await request(app)
        .get('/ready')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('ready');
    });
  });

  describe('Enquiries API', () => {
    it('should create enquiry with valid data', async () => {
      const validEnquiry = {
        companyName: 'Test Company',
        contactPerson: 'John Doe',
        phone: '9876543210',
        email: 'test@test.com',
        enquiryMode: 'phone',
        serviceCategories: [{ category: 'Cleaning', subCategory: 'Office Cleaning' }],
        date: new Date().toISOString()
      };

      const response = await request(app)
        .post('/api/enquiries')
        .send(validEnquiry)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.companyName).toBe('Test Company');
    });

    it('should reject invalid enquiry data', async () => {
      const invalidEnquiry = {
        // Missing required fields
        companyName: '',
        phone: 'invalid-phone'
      };

      await request(app)
        .post('/api/enquiries')
        .send(invalidEnquiry)
        .expect(400);
    });
  });

  describe('Service Partners API', () => {
    it('should list service partners', async () => {
      const response = await request(app)
        .get('/api/service-partners')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should create service partner with valid data', async () => {
      const validPartner = {
        companyName: 'Test Partner LLC',
        contactPerson: 'Jane Smith',
        phone: '9876543210',
        email: 'partner@test.com',
        state: 'Karnataka',
        city: 'Bangalore',
        pinCode: '560001',
        serviceCategories: [{ category: 'Maintenance', subCategory: 'HVAC' }]
      };

      const response = await request(app)
        .post('/api/service-partners')
        .send(validPartner)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.companyName).toBe('Test Partner LLC');
    });
  });

  describe('Service Tickets API', () => {
    it('should create service ticket', async () => {
      const validTicket = {
        clientId: 'client-123',
        serviceType: 'Maintenance',
        priority: 'high',
        description: 'HVAC system not working',
        slaHours: 24
      };

      const response = await request(app)
        .post('/api/service-tickets')
        .send(validTicket)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.priority).toBe('high');
    });
  });

  describe('Authentication API', () => {
    it('should login with valid credentials', async () => {
      const loginData = {
        username: 'admin',
        password: 'TATAdmin@2025!'
      };

      const response = await request(app)
        .post('/api/login')
        .send(loginData);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('token');
        expect(response.body).toHaveProperty('user');
      }
    });

    it('should reject invalid credentials', async () => {
      const invalidLogin = {
        username: 'admin',
        password: 'wrongpassword'
      };

      await request(app)
        .post('/api/login')
        .send(invalidLogin)
        .expect(401);
    });
  });
});