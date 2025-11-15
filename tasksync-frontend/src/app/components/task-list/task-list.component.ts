import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { SocketService } from '../../services/socket.service';
import { Task } from '../../models/task.model';
import { Subscription } from 'rxjs';
import { TaskFormComponent } from '../task-form/task-form.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, TaskFormComponent],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.css']
})
export class TaskListComponent implements OnInit, OnDestroy {
  tasks: Task[] = [];
  selectedTask: Task | null = null;
  isLoading = false;
  error: string | null = null;
  
  private subscriptions: Subscription[] = [];

  constructor(
    private taskService: TaskService,
    public socketService: SocketService
  ) {}

  async ngOnInit() {
    await this.loadTasks();
    this.setupSocketListeners();
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.socketService.disconnect();
  }

  // Cargar todas las tareas desde el servidor
  async loadTasks() {
    this.isLoading = true;
    this.error = null;
    try {
      this.tasks = await this.taskService.getTasks();
    } catch (error) {
      this.error = 'Error al cargar las tareas';
      console.error(error);
    } finally {
      this.isLoading = false;
    }
  }

  // Configurar listeners de Socket.IO para actualizaciones en tiempo real
  private setupSocketListeners() {
    this.socketService.connect();

    // Escuchar cuando se agrega una nueva tarea
    const addedSub = this.socketService.onTaskAdded().subscribe(task => {
      console.log('Nueva tarea agregada:', task);
      // Verificar que no existe ya en la lista
      const exists = this.tasks.find(t => t.id === task.id);
      if (!exists) {
        this.tasks.push(task);
      }
    });

    // Escuchar cuando se actualiza una tarea
    const updatedSub = this.socketService.onTaskUpdated().subscribe(task => {
      console.log('Tarea actualizada:', task);
      const index = this.tasks.findIndex(t => t.id === task.id);
      if (index !== -1) {
        this.tasks[index] = task;
      }
    });

    // Escuchar cuando se elimina una tarea
    const deletedSub = this.socketService.onTaskDeleted().subscribe(taskId => {
      console.log('Tarea eliminada:', taskId);
      this.tasks = this.tasks.filter(t => t.id !== taskId);
    });

    this.subscriptions.push(addedSub, updatedSub, deletedSub);
  }

  // Alternar estado de completado de una tarea
  async toggleComplete(task: Task) {
    try {
      await this.taskService.updateTask(task.id, { 
        completed: !task.completed 
      });
    } catch (error) {
      console.error('Error al actualizar tarea:', error);
      this.error = 'Error al actualizar la tarea';
    }
  }

  // Seleccionar tarea para editar
  editTask(task: Task) {
    this.selectedTask = { ...task };
  }

  // Eliminar una tarea
  async deleteTask(id: number) {
    if (confirm('¿Estás seguro de eliminar esta tarea?')) {
      try {
        await this.taskService.deleteTask(id);
      } catch (error) {
        console.error('Error al eliminar tarea:', error);
        this.error = 'Error al eliminar la tarea';
      }
    }
  }

  // Manejar evento de tarea guardada desde el formulario
  onTaskSaved() {
    this.selectedTask = null;
    // No necesitamos recargar las tareas porque Socket.IO las actualizará automáticamente
  }

  // Cancelar edición
  onCancelEdit() {
    this.selectedTask = null;
  }
}
