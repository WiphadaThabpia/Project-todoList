import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateTodoDto, UpdateTodoDto } from './todo.schema.js';
import type { Todo } from './todo.js';

@Injectable()
export class TodosService {
  /** ที่เก็บข้อมูลชั่วคราวใน memory — ข้อมูลหายเมื่อ restart server */
  private readonly todos = new Map<string, Todo>();

  /**
   * สร้าง id ถัดไปจากค่ามากที่สุดของรายการที่ยังเหลืออยู่
   * - ไม่มีรายการ → 001
   * - มีรายการ → (id มากที่สุด) + 1
   * - ครบ 999 → 409 Conflict เพื่อรักษารูปแบบ 3 หลัก
   */
  private generateId(): string {
    const maxId = Math.max(0, ...[...this.todos.keys()].map(Number));

    if (maxId >= 999) {
      throw new ConflictException('Todo id limit (999) has been reached');
    }

    return String(maxId + 1).padStart(3, '0');
  }

  create(dto: CreateTodoDto): Todo {
    const now = new Date().toISOString();
    const todo: Todo = {
      id: this.generateId(),
      title: dto.title,
      description: dto.description,
      status: dto.status,
      dueDate: dto.dueDate ?? null,
      createdAt: now,
      updatedAt: now,
    };

    this.todos.set(todo.id, todo);
    return todo;
  }

  /** คืนรายการทั้งหมด เรียงจากใหม่ไปเก่าตาม createdAt */
  findAll(): Todo[] {
    return [...this.todos.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  findOne(id: string): Todo {
    const todo = this.todos.get(id);
    if (!todo) {
      throw new NotFoundException(`Todo with id "${id}" was not found`);
    }
    return todo;
  }

  /**
   * แก้ไขเฉพาะฟิลด์ที่ส่งมา
   * updatedAt เปลี่ยนทุกครั้งที่สำเร็จ แม้ค่าที่ส่งมาจะเหมือนค่าเดิม
   */
  update(id: string, dto: UpdateTodoDto): Todo {
    const current = this.findOne(id);
    const updated: Todo = {
      ...current,
      ...dto,
      updatedAt: new Date().toISOString(),
    };

    this.todos.set(id, updated);
    return updated;
  }

  remove(id: string): void {
    this.findOne(id);
    this.todos.delete(id);
  }
}
