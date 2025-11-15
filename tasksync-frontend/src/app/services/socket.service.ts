import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';
import { Task } from '../models/task.model';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket;
  private readonly SERVER_URL = 'http://localhost:3000';

  constructor() {
    this.socket = io(this.SERVER_URL);
  }

  // Conectar al servidor
  connect(): void {
    if (!this.socket.connected) {
      this.socket.connect();
    }
  }

  // Desconectar del servidor
  disconnect(): void {
    if (this.socket.connected) {
      this.socket.disconnect();
    }
  }

  // Escuchar evento: nueva tarea agregada
  onTaskAdded(): Observable<Task> {
    return new Observable(observer => {
      this.socket.on('taskAdded', (task: Task) => {
        observer.next(task);
      });
    });
  }

  // Escuchar evento: tarea actualizada
  onTaskUpdated(): Observable<Task> {
    return new Observable(observer => {
      this.socket.on('taskUpdated', (task: Task) => {
        observer.next(task);
      });
    });
  }

  // Escuchar evento: tarea eliminada
  onTaskDeleted(): Observable<number> {
    return new Observable(observer => {
      this.socket.on('taskDeleted', (taskId: number) => {
        observer.next(taskId);
      });
    });
  }

  // Verificar estado de conexión
  isConnected(): boolean {
    return this.socket.connected;
  }
}
