/**
 * สถานะทั้งหมดที่รายการงานหนึ่งรายการเป็นได้
 * Frontend เป็นผู้แปลค่าเหล่านี้เป็นข้อความภาษาไทย
 */
export const TODO_STATUSES = ['pending', 'in_progress', 'completed'] as const;

export type TodoStatus = (typeof TODO_STATUSES)[number];
