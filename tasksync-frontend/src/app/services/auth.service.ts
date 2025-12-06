import { Injectable } from '@angular/core';
import axios, { AxiosInstance } from 'axios';

export interface User {
  id: number;
  username: string;
  mfaEnabled: boolean;
}

export interface LoginResponse {
  token?: string;
  requiresMFA?: boolean;
  userId?: number;
  message?: string;
  user?: User;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private api: AxiosInstance;
  private readonly API_URL = 'http://localhost:3000';
  private currentUser: User | null = null;

  constructor() {
    this.api = axios.create({
      baseURL: this.API_URL,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Configurar interceptor para agregar token a las peticiones
    this.api.interceptors.request.use(config => {
      const token = this.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Cargar usuario si existe token
    const storedUser = sessionStorage.getItem('currentUser');
    if (storedUser) {
      this.currentUser = JSON.parse(storedUser);
    }
  }

  // Registrar nuevo usuario
  async register(username: string, password: string): Promise<any> {
    try {
      const response = await this.api.post('/register', { username, password });
      return response.data;
    } catch (error: any) {
      throw error.response?.data?.message || 'Error al registrar usuario';
    }
  }

  // Login inicial (paso 1)
  async login(username: string, password: string): Promise<LoginResponse> {
    try {
      const response = await this.api.post<LoginResponse>('/login', { username, password });
      
      // Si no requiere MFA, guardar token directamente
      if (response.data.token && response.data.user) {
        this.setToken(response.data.token);
        this.setUser(response.data.user);
      }
      
      return response.data;
    } catch (error: any) {
      throw error.response?.data?.message || 'Error al iniciar sesión';
    }
  }

  // Verificar código MFA (paso 2)
  async verifyMFA(userId: number, token: string): Promise<LoginResponse> {
    try {
      const response = await this.api.post<LoginResponse>('/verify-mfa', { userId, token });
      
      if (response.data.token && response.data.user) {
        this.setToken(response.data.token);
        this.setUser(response.data.user);
      }
      
      return response.data;
    } catch (error: any) {
      throw error.response?.data?.message || 'Error al verificar MFA';
    }
  }

  // Generar QR para MFA
  async generateMFA(): Promise<{ secret: string; qrCode: string }> {
    try {
      const response = await this.api.get('/generate-mfa');
      return response.data;
    } catch (error: any) {
      throw error.response?.data?.message || 'Error al generar MFA';
    }
  }

  // Habilitar MFA después de verificar
  async enableMFA(token: string): Promise<any> {
    try {
      const response = await this.api.post('/enable-mfa', { token });
      
      // Actualizar usuario actual
      if (this.currentUser) {
        this.currentUser.mfaEnabled = true;
        this.setUser(this.currentUser);
      }
      
      return response.data;
    } catch (error: any) {
      throw error.response?.data?.message || 'Error al habilitar MFA';
    }
  }

  // Cerrar sesión
  logout(): void {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('currentUser');
    this.currentUser = null;
  }

  // Obtener token
  getToken(): string | null {
    return sessionStorage.getItem('token');
  }

  // Guardar token
  private setToken(token: string): void {
    sessionStorage.setItem('token', token);
  }

  // Obtener usuario actual
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Guardar usuario
  private setUser(user: User): void {
    this.currentUser = user;
    sessionStorage.setItem('currentUser', JSON.stringify(user));
  }

  // Verificar si está autenticado
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  // Verificar si el token ha expirado
  isTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) return true;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiry = payload.exp * 1000;
      return Date.now() > expiry;
    } catch {
      return true;
    }
  }
}
