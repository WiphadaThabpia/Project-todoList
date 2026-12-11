import { z } from 'zod';
import { TODO_STATUSES } from './todo-status.js';

/**
 * กติกาของฟิลด์ที่ผู้ใช้ส่งมาได้ ใช้ร่วมกันทั้ง create และ update
 * ยังไม่ใส่ default/optional ที่นี่ เพื่อไม่ให้ PATCH เผลอเติมค่าทับของเดิม
 */
const todoFields = {
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000),
  status: z.enum(TODO_STATUSES),
  dueDate: z.iso.date().nullable(),
};

/** ใช้ตอน POST /todos */
export const createTodoSchema = z.object({
  title: todoFields.title,
  description: todoFields.description.default(''),
  status: todoFields.status.default('pending'),
  dueDate: todoFields.dueDate.optional(),
});

/** ใช้ตอน PATCH /todos/:id — ทุกฟิลด์ไม่บังคับ แต่ต้องมีอย่างน้อย 1 ฟิลด์ */
export const updateTodoSchema = z
  .object({
    title: todoFields.title.optional(),
    description: todoFields.description.optional(),
    status: todoFields.status.optional(),
    dueDate: todoFields.dueDate.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

/** ใช้ตรวจ :id ใน path (running id 3 หลัก เช่น "001") */
export const todoIdSchema = z
  .string()
  .regex(/^\d{3}$/, 'ID must be a 3-digit number');

export type CreateTodoDto = z.infer<typeof createTodoSchema>;
export type UpdateTodoDto = z.infer<typeof updateTodoSchema>;
