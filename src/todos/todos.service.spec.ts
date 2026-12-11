import { ConflictException, NotFoundException } from '@nestjs/common';
import { createTodoSchema, updateTodoSchema } from './todo.schema.js';
import { TodosService } from './todos.service.js';

const createDto = (input: Record<string, unknown>) =>
  createTodoSchema.parse(input);

const UNKNOWN_ID = '999';

describe('TodosService', () => {
  let service: TodosService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-11T10:00:00.000Z'));
    service = new TodosService();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('create', () => {
    it('applies the defaults for description, status and dueDate', () => {
      const todo = service.create(createDto({ title: 'Read NestJS docs' }));

      expect(todo).toEqual({
        id: '001',
        title: 'Read NestJS docs',
        description: '',
        status: 'pending',
        dueDate: null,
        createdAt: '2026-12-11T10:00:00.000Z',
        updatedAt: '2026-12-11T10:00:00.000Z',
      });
    });

    it('continues from the highest existing id', () => {
      service.create(createDto({ title: 'First' }));
      service.create(createDto({ title: 'Second' }));
      service.create(createDto({ title: 'Third' }));

      const fourth = service.create(createDto({ title: 'Fourth' }));

      expect(fourth.id).toBe('004');
    });

    it('does not fill gaps left by deleted todos', () => {
      for (const title of ['One', 'Two', 'Three', 'Four', 'Five']) {
        service.create(createDto({ title }));
      }

      service.remove('002');
      service.remove('003');

      const sixth = service.create(createDto({ title: 'Six' }));

      expect(sixth.id).toBe('006');
      expect(
        service
          .findAll()
          .map((todo) => todo.id)
          .sort(),
      ).toEqual(['001', '004', '005', '006']);
    });

    it('reuses the freed id when the todo with the highest id is deleted', () => {
      service.create(createDto({ title: 'First' }));
      service.create(createDto({ title: 'Second' }));

      service.remove('002');

      const recreated = service.create(createDto({ title: 'Recreated' }));

      expect(recreated.id).toBe('002');
      expect(service.findOne('001').title).toBe('First');
    });

    it('restarts at 001 when every todo was deleted', () => {
      const first = service.create(createDto({ title: 'First' }));
      const second = service.create(createDto({ title: 'Second' }));

      service.remove(first.id);
      service.remove(second.id);

      const restarted = service.create(createDto({ title: 'Restarted' }));
      const next = service.create(createDto({ title: 'Next' }));

      expect(restarted.id).toBe('001');
      expect(next.id).toBe('002');
    });

    it('refuses to create more than 999 todos', () => {
      for (let index = 1; index <= 999; index += 1) {
        service.create(createDto({ title: `Todo ${index}` }));
      }

      expect(service.findAll()).toHaveLength(999);
      expect(() => service.create(createDto({ title: 'Overflow' }))).toThrow(
        ConflictException,
      );
      expect(service.findAll()).toHaveLength(999);
    });

    it('keeps the dueDate when one is provided', () => {
      const todo = service.create(
        createDto({ title: 'Read NestJS docs', dueDate: '2026-12-20' }),
      );

      expect(todo.dueDate).toBe('2026-12-20');
    });
  });

  describe('findAll', () => {
    it('returns every todo, newest first', () => {
      const first = service.create(createDto({ title: 'First' }));

      vi.setSystemTime(new Date('2026-12-11T11:00:00.000Z'));
      const second = service.create(createDto({ title: 'Second' }));

      expect(service.findAll().map((todo) => todo.id)).toEqual([
        second.id,
        first.id,
      ]);
    });
  });

  describe('findOne', () => {
    it('returns the todo with the given id', () => {
      const todo = service.create(createDto({ title: 'Read NestJS docs' }));

      expect(service.findOne(todo.id)).toBe(todo);
    });

    it('throws NotFoundException when the id does not exist', () => {
      expect(() => service.findOne(UNKNOWN_ID)).toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('changes only the fields that were sent', () => {
      const todo = service.create(
        createDto({ title: 'Read NestJS docs', dueDate: '2026-12-20' }),
      );

      vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
      const updated = service.update(
        todo.id,
        updateTodoSchema.parse({ status: 'in_progress' }),
      );

      expect(updated).toMatchObject({
        id: todo.id,
        title: 'Read NestJS docs',
        description: '',
        status: 'in_progress',
        dueDate: '2026-12-20',
        createdAt: '2026-12-11T10:00:00.000Z',
        updatedAt: '2026-12-11T12:00:00.000Z',
      });
    });

    it('bumps updatedAt even when the values are unchanged', () => {
      const todo = service.create(createDto({ title: 'Read NestJS docs' }));

      vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
      const updated = service.update(
        todo.id,
        updateTodoSchema.parse({ title: todo.title }),
      );

      expect(updated.updatedAt).toBe('2026-12-11T12:00:00.000Z');
      expect(updated.createdAt).toBe(todo.createdAt);
    });

    it('clears the dueDate when null is sent', () => {
      const todo = service.create(
        createDto({ title: 'Read NestJS docs', dueDate: '2026-12-20' }),
      );

      const updated = service.update(
        todo.id,
        updateTodoSchema.parse({ dueDate: null }),
      );

      expect(updated.dueDate).toBeNull();
    });

    it('throws NotFoundException when the id does not exist', () => {
      expect(() =>
        service.update(UNKNOWN_ID, updateTodoSchema.parse({ title: 'x' })),
      ).toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes the todo', () => {
      const todo = service.create(createDto({ title: 'Read NestJS docs' }));

      service.remove(todo.id);

      expect(service.findAll()).toEqual([]);
    });

    it('throws NotFoundException when the id does not exist', () => {
      expect(() => service.remove(UNKNOWN_ID)).toThrow(NotFoundException);
    });
  });
});
