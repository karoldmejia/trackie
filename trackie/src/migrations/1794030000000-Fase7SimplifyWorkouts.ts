import { MigrationInterface, QueryRunner } from 'typeorm';

export class Fase7SimplifyWorkouts1794030000000 implements MigrationInterface {
    name = 'Fase7SimplifyWorkouts1794030000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Crear el enum workout_logs_type_enum
        await queryRunner.query(`
            CREATE TYPE workout_logs_type_enum AS ENUM ('upper','lower','full','cardio','running','spinning','crossfit','hiking');
        `);

        // 2. Crear la tabla workout_logs
        await queryRunner.query(`
            CREATE TABLE workout_logs (
                id uuid NOT NULL DEFAULT uuid_generate_v4(),
                "dailyLogId" uuid NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
                type workout_logs_type_enum NOT NULL,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now(),
                CONSTRAINT "PK_workout_logs" PRIMARY KEY (id)
            )
        `);

        // 3. Crear índice en dailyLogId
        await queryRunner.query(
            `CREATE INDEX "IDX_workout_logs_dailyLogId" ON workout_logs("dailyLogId")`,
        );

        // 4. Insertar métricas en metric_types si no existen (workout_done y workout_count)
        await queryRunner.query(`
            INSERT INTO "metric_types" ("key", "label", "type", "unit", "isUniversal", "isDerived", "isActive") VALUES
                ('workout_done', 'Workout Done', 'boolean', '', true, true, true),
                ('workout_count', 'Workout Count', 'number', 'unidad', true, true, true)
            ON CONFLICT ("key") DO NOTHING
        `);

        // 5. Borrar tablas viejas en orden por FKs
        await queryRunner.query(`DROP TABLE IF EXISTS workout_block_executions CASCADE;`);
        await queryRunner.query(`DROP TABLE IF EXISTS workout_executions CASCADE;`);
        await queryRunner.query(`DROP TABLE IF EXISTS workout_block_templates CASCADE;`);
        await queryRunner.query(`DROP TABLE IF EXISTS workout_templates CASCADE;`);
        await queryRunner.query(`DROP TABLE IF EXISTS workout_routines CASCADE;`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // No reverse migration - el modelo viejo fue eliminado intencionalmente
        // Para revertir, se necesitaría recrear todas las tablas antiguas con sus datos
        await queryRunner.query(`-- Downgrade not implemented: workout model simplification was intentional --`);
        // Las tablas antiguas fueron eliminadas en la migration up; no hay datos que restaurar
    }
}