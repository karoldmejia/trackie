import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/ThemedText';
import { WorkoutBlockExecutionInput, WorkoutBlockTemplate } from '@/services/workoutService';
import { theme } from '@/theme';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { FormInput } from '../FormInput';
import { WorkoutBlockRow } from './WorkoutBlockRow';

export interface WorkoutBlockCardProps {
    workoutName: string;
    workoutType: string;
    blocks: WorkoutBlockTemplate[];
    blockInputs: WorkoutBlockExecutionInput[];
    showCheck?: boolean;
    onRemove: () => void;
    onChangeRounds?: (blockIndex: number, value: string) => void;
    onChangeMeasure?: (blockIndex: number, value: string) => void;
    onToggleCompleted?: (blockIndex: number, completed: boolean) => void;
}

export const WorkoutBlockCard: React.FC<WorkoutBlockCardProps> = ({
    workoutName,
    workoutType,
    blocks,
    blockInputs,
    showCheck = true,
    onRemove,
    onChangeRounds,
    onChangeMeasure,
    onToggleCompleted,
}) => {
    const hasBlocks = blocks && blocks.length > 0;

    return (
        <View style={styles.workoutGroup}>
            {/* Header: nombre, tipo y acciones */}
            <View style={styles.workoutItem}>
                <View style={{ flex: 1, marginRight: 12 }}>
                    <ThemedText
                        variant="semiBold"
                        size={13}
                        color={theme.colors.text}
                        numberOfLines={1}
                    >
                        {workoutName}
                        <ThemedText variant="regular" size={12} color={theme.colors.textLight}>
                            {' '}({workoutType})
                        </ThemedText>
                    </ThemedText>
                </View>

                {/* Izquierda: icono cuando no hay bloques */}
                {hasBlocks ? (
                    <View style={styles.emptyStateContainer} />
                ) : (
                    <View style={styles.iconLeftContainer}>
                        <Icon
                            name="Folder"
                            size={18}
                            color={theme.colors.placeholder}
                            backgroundColor="transparent"
                            padding={0}
                        />
                    </View>
                )}

                {/* Derecha: botón de quitar siempre visible */}
                <TouchableOpacity
                    onPress={onRemove}
                    style={styles.removeButton}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Quitar entrenamiento"
                >
                    <Icon
                        name="X"
                        size={16}
                        color={theme.colors.textLight}
                        backgroundColor="transparent"
                        padding={0}
                    />
                </TouchableOpacity>
            </View>

            {/* Bloques */}
            {hasBlocks ? (
                <View style={styles.blocksContainer}>
                    {blocks.map((block, blockIndex) => {
                        const input = blockInputs[blockIndex];
                        const isDistance = block.metricType === 'distance';
                        const isDuration = block.metricType === 'duration';
                        const isReps = block.metricType === 'reps';

                        return (
                            <WorkoutBlockRow
                                key={block.id}
                                block={block}
                                input={input}
                                onChangeRounds={(v) => onChangeRounds?.(blockIndex, String(v))}
                                onChangeMeasure={(v) => onChangeMeasure?.(blockIndex, String(v))}
                                onToggleCompleted={(c) => onToggleCompleted?.(blockIndex, c)}
                                showCheck={showCheck}
                            />
                        );
                    })}
                </View>
            ) : (
                <ThemedText
                    variant="regular"
                    size={12}
                    color={theme.colors.textLight}
                    style={styles.blocksEmpty}
                >
                    No has añadido bloques
                </ThemedText>
            )}

        </View>
    );
};

const styles = StyleSheet.create({
    workoutGroup: {
        backgroundColor: theme.colors.white,
        borderRadius: 20,
        padding: 12,
        marginBottom: 8,
    },
    workoutItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
        paddingVertical: 8,
        gap: 12,
    },
    // Contenedor vacío cuando hay bloques (para mantener simetría)
    emptyStateContainer: {
        width: 20,
        height: 20,
    },
    // Contenedor de icono a la izquierda cuando no hay bloques
    iconLeftContainer: {
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    removeButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    blocksContainer: {
        gap: 8,
        marginTop: 4,
    },
    blocksEmpty: {
        textAlign: 'center',
        paddingVertical: 8,
    },
    actionButtons: {
        flexDirection: 'row',
        marginTop: 4,
        gap: 8,
    },
    actionButton: {
        width: 24,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
});