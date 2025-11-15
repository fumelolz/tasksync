import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';
import { Task } from '../../models/task.model';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-form.component.html',
  styleUrls: ['./task-form.component.css']
})
export class TaskFormComponent implements OnChanges {
  @Input() task: Task | null = null;
  @Output() taskSaved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  title = '';
  description = '';
  isSubmitting = false;
  error: string | null = null;

  constructor(private taskService: TaskService) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['task'] && this.task) {
      this.title = this.task.title;
      this.description = this.task.description;
    }
  }

  async onSubmit() {
    if (!this.title.trim()) {
      this.error = 'El título es requerido';
      return;
    }

    this.isSubmitting = true;
    this.error = null;

    try {
      if (this.task) {
        // Actualizar tarea existente
        await this.taskService.updateTask(this.task.id, {
          title: this.title.trim(),
          description: this.description.trim()
        });
      } else {
        // Crear nueva tarea
        await this.taskService.createTask({
          title: this.title.trim(),
          description: this.description.trim()
        });
      }

      this.resetForm();
      this.taskSaved.emit();
    } catch (error) {
      console.error('Error al guardar tarea:', error);
      this.error = 'Error al guardar la tarea. Intenta nuevamente.';
    } finally {
      this.isSubmitting = false;
    }
  }

  onCancel() {
    this.resetForm();
    this.cancelled.emit();
  }

  private resetForm() {
    this.title = '';
    this.description = '';
    this.error = null;
  }

  get isEditMode(): boolean {
    return this.task !== null;
  }
}
