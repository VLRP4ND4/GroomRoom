export type UserRole = 'guest' | 'user' | 'admin';

export interface User {
  id: number;
  fio: string;
  login: string;
  email: string;
  role: 'user' | 'admin';
}

export type RequestStatus = 'Новая' | 'Обработка данных' | 'Услуга оказана';

export interface GroomRequest {
  id: number;
  userId: number;
  petName: string;
  photo: string;
  resultPhoto: string;
  status: RequestStatus;
  createdAt: string;
}

export type ApiErrors = Record<string, string>;
