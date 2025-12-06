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
    // Inicializar socket sin conectar automáticamente
    this.socket = io(this.SERVER_URL, {
      autoConnect: false
    });
  }

  // Conectar al servidor con autenticación JWT
  connect(): void {
    const token = sessionStorage.getItem('token');
    
    if (!token) {
      console.error('No hay token disponible para conectar Socket.IO');
      return;
    }

    // Configurar token en el handshake
    this.socket.auth = { token };
    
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
