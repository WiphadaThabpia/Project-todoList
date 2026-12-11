import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import type { Todo } from './todo.js';
import {
  createTodoSchema,
  todoIdSchema,
  updateTodoSchema,
  type CreateTodoDto,
  type UpdateTodoDto,
} from './todo.schema.js';
import { TodosService } from './todos.service.js';

@Controller('todos')
export class TodosController {
  constructor(private readonly todos: TodosService) {}

  @Post()
  create(@Body({ schema: createTodoSchema }) dto: CreateTodoDto): Todo {
    return this.todos.create(dto);
  }

  @Get()
  findAll(): Todo[] {
    return this.todos.findAll();
  }

  @Get(':id')
  findOne(@Param('id', { schema: todoIdSchema }) id: string): Todo {
    return this.todos.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: todoIdSchema }) id: string,
    @Body({ schema: updateTodoSchema }) dto: UpdateTodoDto,
  ): Todo {
    return this.todos.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', { schema: todoIdSchema }) id: string): void {
    this.todos.remove(id);
  }
}
