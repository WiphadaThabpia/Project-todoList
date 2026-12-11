import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

const UNKNOWN_ID = '999';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Todos (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  const createTodo = (body: Record<string, unknown>) =>
    http().post('/todos').send(body);

  const createTodoId = async () => {
    const response = await createTodo({ title: 'Read NestJS docs' }).expect(
      201,
    );
    return response.body.id as string;
  };

  it('creates a todo with defaults', async () => {
    const response = await createTodo({
      title: '  Read NestJS docs  ',
    }).expect(201);

    expect(response.body).toMatchObject({
      title: 'Read NestJS docs',
      description: '',
      status: 'pending',
      dueDate: null,
    });
    expect(response.body.id).toBe('001');
    expect(response.body.createdAt).toBe(response.body.updatedAt);
  });

  it('assigns sequential running ids', async () => {
    const first = await createTodo({ title: 'First' }).expect(201);
    const second = await createTodo({ title: 'Second' }).expect(201);

    expect(first.body.id).toBe('001');
    expect(second.body.id).toBe('002');
  });

  it('reuses the freed id when the todo with the highest id is deleted', async () => {
    await createTodo({ title: 'First' }).expect(201);
    const second = await createTodo({ title: 'Second' }).expect(201);

    await http().delete(`/todos/${second.body.id}`).expect(204);
    const recreated = await createTodo({ title: 'Recreated' }).expect(201);

    expect(recreated.body.id).toBe('002');
    await http().get('/todos/001').expect(200);
  });

  it('continues from the highest remaining id after deleting a middle todo', async () => {
    await createTodo({ title: 'First' }).expect(201);
    const second = await createTodo({ title: 'Second' }).expect(201);
    await createTodo({ title: 'Third' }).expect(201);

    await http().delete(`/todos/${second.body.id}`).expect(204);
    const fourth = await createTodo({ title: 'Fourth' }).expect(201);

    expect(fourth.body.id).toBe('004');
  });

  it('restarts at 001 after every todo is deleted', async () => {
    const first = await createTodo({ title: 'First' }).expect(201);
    const second = await createTodo({ title: 'Second' }).expect(201);

    await http().delete(`/todos/${first.body.id}`).expect(204);
    await http().delete(`/todos/${second.body.id}`).expect(204);
    const restarted = await createTodo({ title: 'Restarted' }).expect(201);

    expect(restarted.body.id).toBe('001');
  });

  it('creates a todo with a date-only dueDate', async () => {
    const response = await createTodo({
      title: 'Read NestJS docs',
      dueDate: '2026-12-20',
    }).expect(201);

    expect(response.body.dueDate).toBe('2026-12-20');
  });

  it('lists every created todo', async () => {
    const first = await createTodo({ title: 'First' }).expect(201);
    const second = await createTodo({ title: 'Second' }).expect(201);

    const response = await http().get('/todos').expect(200);

    expect(response.body).toHaveLength(2);
    expect(response.body.map((todo: { id: string }) => todo.id)).toEqual(
      expect.arrayContaining([first.body.id, second.body.id]),
    );
  });

  it('returns a todo by id', async () => {
    const id = await createTodoId();

    const response = await http().get(`/todos/${id}`).expect(200);

    expect(response.body).toMatchObject({ id, title: 'Read NestJS docs' });
  });

  it('answers 404 for an unknown id', async () => {
    await http().get(`/todos/${UNKNOWN_ID}`).expect(404);
  });

  it('answers 400 for a malformed id', async () => {
    await http().get('/todos/abc').expect(400);
    await http().get('/todos/1').expect(400);
  });

  it('updates only the fields that were sent', async () => {
    const id = await createTodoId();
    const before = await http().get(`/todos/${id}`).expect(200);

    await sleep(20);
    const response = await http()
      .patch(`/todos/${id}`)
      .send({ status: 'in_progress' })
      .expect(200);

    expect(response.body).toMatchObject({
      id,
      title: 'Read NestJS docs',
      description: '',
      status: 'in_progress',
      dueDate: null,
      createdAt: before.body.createdAt,
    });
    expect(response.body.updatedAt > before.body.updatedAt).toBe(true);
  });

  it('bumps updatedAt even when the values are unchanged', async () => {
    const id = await createTodoId();
    const before = await http().get(`/todos/${id}`).expect(200);

    await sleep(20);
    const response = await http()
      .patch(`/todos/${id}`)
      .send({ title: 'Read NestJS docs' })
      .expect(200);

    expect(response.body.updatedAt > before.body.updatedAt).toBe(true);
  });

  it('clears the dueDate when null is sent', async () => {
    const created = await createTodo({
      title: 'Read NestJS docs',
      dueDate: '2026-12-20',
    }).expect(201);

    const response = await http()
      .patch(`/todos/${created.body.id}`)
      .send({ dueDate: null })
      .expect(200);

    expect(response.body.dueDate).toBeNull();
  });

  it('rejects an empty patch body', async () => {
    const id = await createTodoId();

    await http().patch(`/todos/${id}`).send({}).expect(400);
  });

  it('rejects an unsupported status', async () => {
    await createTodo({ title: 'Read NestJS docs', status: 'done' }).expect(400);
  });

  it('rejects a dueDate that contains a time', async () => {
    await createTodo({
      title: 'Read NestJS docs',
      dueDate: '2026-12-20T09:00:00.000Z',
    }).expect(400);
  });

  it('deletes a todo', async () => {
    const id = await createTodoId();

    await http().delete(`/todos/${id}`).expect(204);

    await http().get(`/todos/${id}`).expect(404);
  });

  it('answers 404 when deleting an unknown id', async () => {
    await http().delete(`/todos/${UNKNOWN_ID}`).expect(404);
  });
});
