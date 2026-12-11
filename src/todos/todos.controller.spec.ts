import { Test } from '@nestjs/testing';
import type { Todo } from './todo.js';
import { createTodoSchema, updateTodoSchema } from './todo.schema.js';
import { TodosController } from './todos.controller.js';
import { TodosService } from './todos.service.js';

const TODO_ID = '001';

const makeTodo = (overrides: Partial<Todo> = {}): Todo => ({
  id: TODO_ID,
  title: 'Read NestJS docs',
  description: '',
  status: 'pending',
  dueDate: null,
  createdAt: '2026-12-11T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
  ...overrides,
});

describe('TodosController', () => {
  let controller: TodosController;

  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TodosController],
      providers: [{ provide: TodosService, useValue: service }],
    }).compile();

    controller = moduleRef.get(TodosController);
    vi.clearAllMocks();
  });

  it('delegates create to the service', () => {
    const dto = createTodoSchema.parse({ title: 'Read NestJS docs' });
    const todo = makeTodo();
    service.create.mockReturnValue(todo);

    expect(controller.create(dto)).toBe(todo);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('delegates findAll to the service', () => {
    const todos = [makeTodo()];
    service.findAll.mockReturnValue(todos);

    expect(controller.findAll()).toBe(todos);
    expect(service.findAll).toHaveBeenCalledWith();
  });

  it('delegates findOne to the service', () => {
    const todo = makeTodo();
    service.findOne.mockReturnValue(todo);

    expect(controller.findOne(TODO_ID)).toBe(todo);
    expect(service.findOne).toHaveBeenCalledWith(TODO_ID);
  });

  it('delegates update to the service', () => {
    const dto = updateTodoSchema.parse({ status: 'in_progress' });
    const todo = makeTodo({ status: 'in_progress' });
    service.update.mockReturnValue(todo);

    expect(controller.update(TODO_ID, dto)).toBe(todo);
    expect(service.update).toHaveBeenCalledWith(TODO_ID, dto);
  });

  it('delegates remove to the service', () => {
    service.remove.mockReturnValue(undefined);

    expect(controller.remove(TODO_ID)).toBeUndefined();
    expect(service.remove).toHaveBeenCalledWith(TODO_ID);
  });
});
