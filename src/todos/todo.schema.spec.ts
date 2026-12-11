import {
  createTodoSchema,
  todoIdSchema,
  updateTodoSchema,
} from './todo.schema.js';

describe('todo schemas', () => {
  describe('createTodoSchema', () => {
    it('trims the title and fills in the defaults', () => {
      const parsed = createTodoSchema.parse({ title: '  Read NestJS docs  ' });

      expect(parsed).toEqual({
        title: 'Read NestJS docs',
        description: '',
        status: 'pending',
      });
    });

    it('accepts a dueDate in YYYY-MM-DD format', () => {
      const parsed = createTodoSchema.parse({
        title: 'Read NestJS docs',
        dueDate: '2026-12-20',
      });

      expect(parsed.dueDate).toBe('2026-12-20');
    });

    it('rejects an empty title', () => {
      expect(() => createTodoSchema.parse({ title: '   ' })).toThrow();
    });

    it.each(['done', 'PENDING', 'in-progress'])(
      'rejects the unsupported status %s',
      (status) => {
        expect(() =>
          createTodoSchema.parse({ title: 'Read NestJS docs', status }),
        ).toThrow();
      },
    );

    it.each([
      '2026-12-20T09:00:00.000Z',
      '2026-13-01',
      '2026-02-31',
      'tomorrow',
    ])('rejects the invalid dueDate %s', (dueDate) => {
      expect(() =>
        createTodoSchema.parse({ title: 'Read NestJS docs', dueDate }),
      ).toThrow();
    });

    it('strips fields the client is not allowed to set', () => {
      const parsed = createTodoSchema.parse({
        title: 'Read NestJS docs',
        id: 'client-made-id',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2020-01-01T00:00:00.000Z',
      });

      expect(parsed).not.toHaveProperty('id');
      expect(parsed).not.toHaveProperty('createdAt');
      expect(parsed).not.toHaveProperty('updatedAt');
    });
  });

  describe('todoIdSchema', () => {
    it('accepts a 3-digit running id', () => {
      expect(todoIdSchema.parse('001')).toBe('001');
    });

    it.each(['1', '0001', 'abc', '', '00a', ' 001'])(
      'rejects the invalid id %s',
      (id) => {
        expect(() => todoIdSchema.parse(id)).toThrow();
      },
    );
  });

  describe('updateTodoSchema', () => {
    it('accepts a single field', () => {
      expect(updateTodoSchema.parse({ status: 'in_progress' })).toEqual({
        status: 'in_progress',
      });
    });

    it('accepts null to clear the dueDate', () => {
      expect(updateTodoSchema.parse({ dueDate: null })).toEqual({
        dueDate: null,
      });
    });

    it('rejects an empty body', () => {
      expect(() => updateTodoSchema.parse({})).toThrow(
        'At least one field must be provided',
      );
    });

    it('rejects a body that only contains fields the client may not set', () => {
      expect(() => updateTodoSchema.parse({ id: 'client-made-id' })).toThrow();
    });

    it('rejects an invalid status', () => {
      expect(() => updateTodoSchema.parse({ status: 'done' })).toThrow();
    });
  });
});
