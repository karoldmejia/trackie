import { IsEnum, IsUUID } from 'class-validator';
import { WorkoutType } from '../enums/workout-type.enum';

export class CreateWorkoutLogDto {
    @IsUUID()
    dailyLogId: string;

    @IsEnum(WorkoutType)
    type: WorkoutType;
}

export class UpdateWorkoutLogDto {
    @IsEnum(WorkoutType)
    type: WorkoutType;
}