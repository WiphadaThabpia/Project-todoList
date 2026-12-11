import type { TodoStatus } from './todo-status.js';

/**
 * รูปร่างของรายการงานหนึ่งรายการ
 * วันที่ทั้งหมดเก็บเป็นข้อความเพื่อให้ส่งกลับเป็น JSON ได้โดยตรง
 */
export interface Todo {
  id: string;
  title: string;
  description: string;
  status: TodoStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}
