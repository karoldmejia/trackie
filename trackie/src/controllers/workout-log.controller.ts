import { HttpCode, HttpStatus, Body, Controller, Delete, Get, Param, Post, Put, ValidationPipe, ParseUUIDPipe } from '@nestjs/common';
import { WorkoutLogService } from '../services/workout-log.service';
import { WorkoutLog } from '../entities/workout-log.entity';
import { WorkoutType } from '../enums/workout-type.enum';

@Controller('daily-logs')
export class WorkoutLogController {
    constructor(private readonly workoutLogService: WorkoutLogService) { }

    @Post(':dailyLogId/workouts')
    async create(
        @Param('dailyLogId', ParseUUIDPipe) dailyLogId: string,
        @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })) dto: { type: WorkoutType },
    ): Promise<WorkoutLog> {
        return this.workoutLogService.create({ dailyLogId, type: dto.type });
    }

    @Get(':dailyLogId/workouts')
    async findByDailyLog(
        @Param('dailyLogId', ParseUUIDPipe) dailyLogId: string,
    ): Promise<WorkoutLog[]> {
        return this.workoutLogService.findByDailyLog(dailyLogId);
    }

    @Put(':dailyLogId/workouts/:id')
    async update(
        @Param('dailyLogId', ParseUUIDPipe) dailyLogId: string,
        @Param('id', ParseUUIDPipe) id: string,
        @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })) dto: { type: WorkoutType },
    ): Promise<WorkoutLog> {
        return this.workoutLogService.update(id, { type: dto.type });
    }

    @Delete(':dailyLogId/workouts/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(
        @Param('dailyLogId', ParseUUIDPipe) dailyLogId: string,
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<void> {
        await this.workoutLogService.remove(id);
    }
}