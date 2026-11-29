import api from './api';

export type WorkoutType = 'upper' | 'lower' | 'full' | 'cardio' | 'running' | 'spinning' | 'crossfit' | 'hiking';

export interface WorkoutLog {
    id: string;
    type: WorkoutType;
    createdAt: string;
    updatedAt: string;
}

export interface CreateWorkoutLogDto {
    type: WorkoutType;
}

export interface UpdateWorkoutLogDto {
    type: WorkoutType;
}

export const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
    upper: 'Upper',
    lower: 'Lower',
    full: 'Full',
    cardio: 'Cardio',
    running: 'Running',
    spinning: 'Spinning',
    crossfit: 'Crossfit',
    hiking: 'Hiking',
};

export const workoutService = {
    // Listar workouts de un daily log
    listWorkouts: async (dailyLogId: string): Promise<WorkoutLog[]> => {
        const response = await api.get<WorkoutLog[]>(`/daily-logs/${dailyLogId}/workouts`);
        return response.data;
    },

    // Crear un workout en un daily log
    createWorkout: async (dailyLogId: string, dto: CreateWorkoutLogDto): Promise<WorkoutLog> => {
        const response = await api.post<WorkoutLog>(`/daily-logs/${dailyLogId}/workouts`, dto);
        return response.data;
    },

    // Actualizar un workout
    updateWorkout: async (dailyLogId: string, id: string, dto: UpdateWorkoutLogDto): Promise<WorkoutLog> => {
        const response = await api.put<WorkoutLog>(`/daily-logs/${dailyLogId}/workouts/${id}`, dto);
        return response.data;
    },

    // Borrar un workout
    deleteWorkout: async (dailyLogId: string, id: string): Promise<void> => {
        await api.delete(`/daily-logs/${dailyLogId}/workouts/${id}`);
    },
};

export default workoutService;