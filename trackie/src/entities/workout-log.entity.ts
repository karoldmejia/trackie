import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, Index } from 'typeorm';
import { DailyLog } from './dailylog.entity';
import { WorkoutType } from '../enums/workout-type.enum';

@Entity('workout_logs')
export class WorkoutLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Index()
    @ManyToOne(() => DailyLog, (dailyLog) => dailyLog.workouts, { onDelete: 'CASCADE' })
    dailyLog: DailyLog;

    @Column({ type: 'enum', enum: WorkoutType })
    type: WorkoutType;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}