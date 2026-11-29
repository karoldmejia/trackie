import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { Program } from "./program.entity";

@Entity('program_routines')
@Unique(['programId', 'routineId'])
export class ProgramRoutine {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    programId: string;

    @Column({ type: 'uuid' })
    routineId: string;

    @Column({ type: 'int', default: 0 })
    order: number;

    @ManyToOne(() => Program, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'programId' })
    program: Program;

    // Relations to workout routines have been removed in the simplification.
    // The routineId column is kept for potential future use but without FK constraint.
}