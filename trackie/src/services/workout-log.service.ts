import { BadRequestException, forwardRef, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { DailyLog } from '../entities/dailylog.entity';
import { WorkoutLog } from '../entities/workout-log.entity';
import { WorkoutType } from '../enums/workout-type.enum';
import { ProgramService } from './program.service';

@Injectable()
export class WorkoutLogService {
    private readonly logger = new Logger(WorkoutLogService.name);

    constructor(
        @InjectRepository(WorkoutLog)
        private readonly workoutLogRepo: Repository<WorkoutLog>,
        @InjectRepository(DailyLog)
        private readonly dailyLogRepo: Repository<DailyLog>,
        @Inject(forwardRef(() => ProgramService))
        private readonly programService: ProgramService,
    ) { }

    async create(dto: { dailyLogId: string; type: WorkoutType }): Promise<WorkoutLog> {
        const { dailyLogId, type } = dto;

        const dailyLog = await this.dailyLogRepo.findOne({ where: { id: dailyLogId } });
        if (!dailyLog) {
            throw new NotFoundException(`DailyLog ${dailyLogId} no encontrado`);
        }

        const workoutLog = this.workoutLogRepo.create({ dailyLog, type });
        const saved = await this.workoutLogRepo.save(workoutLog);

        // Sincronizar el ProgramDay del día
        await this.programService.syncProgramDayForDate(dailyLog.date);

        return saved;
    }

    async findByDailyLog(dailyLogId: string): Promise<WorkoutLog[]> {
        const dailyLog = await this.dailyLogRepo.findOne({ where: { id: dailyLogId } });
        if (!dailyLog) {
            return [];
        }
        return this.workoutLogRepo.find({ where: { dailyLog: { id: dailyLogId } } });
    }

    async update(id: string, dto: { type: WorkoutType }): Promise<WorkoutLog> {
        const existing = await this.workoutLogRepo.findOne({ where: { id }, relations: { dailyLog: true } });
        if (!existing) {
            throw new NotFoundException(`WorkoutLog ${id} no encontrado`);
        }

        existing.type = dto.type;
        const saved = await this.workoutLogRepo.save(existing);

        // Sincronizar el ProgramDay del día
        await this.programService.syncProgramDayForDate(existing.dailyLog.date);

        return saved;
    }

    async remove(id: string): Promise<void> {
        const existing = await this.workoutLogRepo.findOne({ where: { id }, relations: { dailyLog: true } });
        if (!existing) {
            throw new NotFoundException(`WorkoutLog ${id} no encontrado`);
        }

        const dailyLogDate = existing.dailyLog.date;
        await this.workoutLogRepo.remove(existing);

        // Sincronizar el ProgramDay del día
        await this.programService.syncProgramDayForDate(dailyLogDate);
    }
}