import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import 'dotenv/config';
import app from './app.js';

const email = `tester${Date.now()}@example.com`;
const password = 'password123';
let accessToken;
let refreshCookie;

beforeAll(async () => {
  // separate database, so real data is never touched
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'devconnect_test' });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('auth', () => {
  it('registers a user and returns an access token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Tester', email, password });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    refreshCookie = res.headers['set-cookie'][0].split(';')[0];
    expect(refreshCookie.startsWith('refreshToken=')).toBe(true);
  });

  it('rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Tester', email, password });
    expect(res.status).toBe(409);
  });

  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Short', email: 'short@example.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email, password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });

  it('logs in with the right password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email, password });
    expect(res.status).toBe(200);
    accessToken = res.body.accessToken;
    refreshCookie = res.headers['set-cookie'][0].split(';')[0];
  });

  it('rotates the refresh token and rejects the old one', async () => {
    const first = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie);
    expect(first.status).toBe(200);
    expect(first.body.accessToken).toBeDefined();

    // using the old (already rotated) token again must fail
    const second = await request(app).post('/api/auth/refresh').set('Cookie', refreshCookie);
    expect(second.status).toBe(401);
  });
});

describe('posts', () => {
  it('blocks creating a post without a token', async () => {
    const res = await request(app).post('/api/posts').send({ content: 'hi' });
    expect(res.status).toBe(401);
  });

  it('creates a post and returns it in the public list', async () => {
    const created = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ content: 'Hello from a test' });
    expect(created.status).toBe(201);

    const list = await request(app).get('/api/posts');
    expect(list.status).toBe(200);
    expect(list.body.items.some((p) => p.content === 'Hello from a test')).toBe(true);
  });

  it('toggles a like on and off', async () => {
    const list = await request(app).get('/api/posts');
    const id = list.body.items[0]._id;

    const like = await request(app)
      .post(`/api/posts/${id}/like`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(like.body.liked).toBe(true);

    const unlike = await request(app)
      .post(`/api/posts/${id}/like`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(unlike.body.liked).toBe(false);
  });
});