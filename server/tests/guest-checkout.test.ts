import { describe, it, expect } from 'vitest';
import { request } from './helpers.js';

describe('Guest Checkout', () => {
  it('should allow placing an order with guest_email and guest_name (no auth)', async () => {
    const res = await request.post('/api/orders').send({
      order_type: 'collection',
      items: [{ productId: 1, variantId: 1, quantity: 1 }],
      guest_email: 'guest@example.com',
      guest_name: 'Guest User',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBeDefined();

    // Verify guest fields on the tracking response
    const trackRes = await request.get(`/api/orders/track/${res.body.data.id}`);
    expect(trackRes.body.data.guest_email).toBe('guest@example.com');
    expect(trackRes.body.data.guest_name).toBe('Guest User');
    expect(trackRes.body.data.user_id).toBeNull();
  });

  it('should reject guest order without guest_email and guest_name', async () => {
    const res = await request.post('/api/orders').send({
      order_type: 'collection',
      items: [{ productId: 1, variantId: 1, quantity: 1 }],
    });
    expect(res.status).toBe(400);
  });
});
