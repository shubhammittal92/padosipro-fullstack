// Shared API request / response types.

export interface User {
  id?: number;
  email: string;
  verified?: boolean;
}

export interface Profile {
  name: string;
  mobile: string;
  address: string;
  businessName?: string | null;
}

export interface ProfileInput {
  name: string;
  mobile: string;
  address: string;
  businessName?: string;
}

export interface AuthSuccess {
  token: string;
  profileComplete: boolean;
}

export interface MessageResponse {
  message: string;
}

export interface MeResponse {
  user: User;
  profile: Profile | null;
  selectedTaskIds: number[];
}

export interface Task {
  id: number;
  name: string;
  description: string;
}

export interface TaskCategory {
  category: string;
  tasks: Task[];
}

export interface SelectResponse {
  selectedTaskIds: number[];
}

export interface SelectedTasksResponse {
  selectedTaskIds: number[];
  tasks: Task[];
}

export interface ProfileResponse {
  profile: Profile;
}

/** Shape of a JSON error body the backend may return. */
export interface ApiErrorBody {
  error?: string;
  needsVerification?: boolean;
  retryAfterSeconds?: number;
  attemptsLeft?: number;
}
