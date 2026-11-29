import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule } from '@nestjs/config';

import { DailyLog } from './entities/dailylog.entity';
import { WeightLog } from './entities/weightlog.entity';
import { Settings } from './entities/setting.entity';
import { DayPlan } from './entities/day-plan.entity';
import { PlannedMeal } from './entities/planned-meal.entity';
import { Dish } from './entities/dish.entity';
import { ShoppingItem } from './entities/shopping-item.entity';
import { ShoppingList } from './entities/shopping-list.entity';
import { MetricType } from './entities/metric-type.entity';
import { DailyLogMetric } from './entities/daily-log-metric.entity';
import { Program } from './entities/program.entity';
import { ProgramMetricTarget } from './entities/program-metric-target.entity';
import { ProgramDay } from './entities/program-day.entity';
import { BodyMetricType } from './entities/body-metric-type.entity';
import { WeightLogMetric } from './entities/weight-log-metric.entity';
import { ProgramMeasurement } from './entities/program-measurement.entity';
import { WorkoutLog } from './entities/workout-log.entity';

import { DailyLogService } from './services/dailylog.service';
import { WeightLogService } from './services/weightlog.service';
import { MetricService } from './services/metric.service';
import { ProgramService } from './services/program.service';
import { SettingsService } from './services/settings.service';
import { UploadService } from './services/upload.service';
import { MealPlannerService } from './services/meal-planner.service';
import { CloudinaryService } from './services/cloudinary.service';
import { ShoppingListService } from './services/shopping-list.service';
import { WorkoutLogService } from './services/workout-log.service';

import { DailyLogController } from './controllers/dailylog.controller';
import { WeightLogController } from './controllers/weightlog.controller';
import { SettingsController } from './controllers/settings.controller';
import { MealPlannerController } from './controllers/meal-planner.controller';
import { ShoppingListController } from './controllers/shopping-list.controller';
import { ProgramController } from './controllers/program.controller';
import { WorkoutLogController } from './controllers/workout-log.controller';
import { MetricTypeController } from './controllers/metric-type.controller';
import { WorkoutType } from './enums/workout-type.enum';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      host: process.env.POSTGRES_HOST,
      port: 5432,
      username: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB,
      // El schema se gestiona con migraciones (src/migrations). Ver `npm run migration:run`.
      entities: [DailyLog, WeightLog, Settings, DayPlan, PlannedMeal, Dish, ShoppingItem, ShoppingList, MetricType, DailyLogMetric, Program, ProgramMetricTarget, ProgramDay, BodyMetricType, WeightLogMetric, ProgramMeasurement, WorkoutLog],
      synchronize: false,
      // Por defecto se fuerza SSL cuando hay DATABASE_URL (producción). Para desarrollo local: DATABASE_SSL=false
      ssl: process.env.DATABASE_URL && process.env.DATABASE_SSL !== 'false'
        ? { rejectUnauthorized: false }
        : false,
    }),

    TypeOrmModule.forFeature([DailyLog, WeightLog, Settings, DayPlan, PlannedMeal, Dish, ShoppingItem, ShoppingList, MetricType, DailyLogMetric, Program, ProgramMetricTarget, ProgramDay, BodyMetricType, WeightLogMetric, ProgramMeasurement, WorkoutLog]),

    MulterModule.register({
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  ],
  controllers: [
    DailyLogController,
    WeightLogController,
    SettingsController,
    MealPlannerController,
    ShoppingListController,
    ProgramController,
    WorkoutLogController,
    MetricTypeController,
  ],
  providers: [
    DailyLogService,
    WeightLogService,
    MetricService,
    ProgramService,
    SettingsService,
    UploadService,
    CloudinaryService,
    MealPlannerService,
    ShoppingListService,
    WorkoutLogService,
  ],
})
export class AppModule {}