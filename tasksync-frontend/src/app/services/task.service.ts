import { Injectable } from '@angular/core';
import axios, { AxiosInstance } from 'axios';
import { Task } from '../models/task.model';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private api: AxiosInstance;
  private readonly API_URL = 'http://localhost:3000';

  constructor() {
    this.api = axios.create({
      baseURL: this.API_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Agregar interceptor para incluir token JWT en todas las peticiones
    this.api.interceptors.request.use(config => {
      const token = sessionStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  // Obtener todas las tareas
  async getTasks(): Promise<Task[]> {
    try {
      const response = await this.api.get<Task[]>('/tasks');
      return response.data;
    } catch (error) {
      console.error('Error al obtener tareas:', error);
      throw error;
    }
  }

  // Obtener una tarea por ID
  async getTaskById(id: number): Promise<Task> {
    try {
      const response = await this.api.get<Task>(`/tasks/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error al obtener tarea:', error);
      throw error;
    }
  }

  // Crear una nueva tarea
  async createTask(task: Partial<Task>): Promise<Task> {
    try {
      const response = await this.api.post<Task>('/tasks', task);
      return response.data;
    } catch (error) {
      console.error('Error al crear tarea:', error);
      throw error;
    }
  }

  // Actualizar una tarea existente
  async updateTask(id: number, task: Partial<Task>): Promise<Task> {
    try {
      const response = await this.api.put<Task>(`/tasks/${id}`, task);
      return response.data;
    } catch (error) {
      console.error('Error al actualizar tarea:', error);
      throw error;
    }
  }

  // Eliminar una tarea
  async deleteTask(id: number): Promise<void> {
    try {
      await this.api.delete(`/tasks/${id}`);
    } catch (error) {
      console.error('Error al eliminar tarea:', error);
      throw error;
    }
  }
}
