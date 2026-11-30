import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/ThemedText';
import { WORKOUT_TYPE_LABELS, WorkoutType } from '@/services/workoutService';
import { theme } from '@/theme';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface WorkoutTagSelectorProps {
    selected: WorkoutType[];
    onAdd: (type: WorkoutType) => void;
    onRemove: (type: WorkoutType) => void;
    available: WorkoutType[];
}

const WorkoutTagSelector: React.FC<WorkoutTagSelectorProps> = ({
    selected,
    onAdd,
    onRemove,
    available,
}) => {
    // Los no elegidos: de los disponibles que no estén ya seleccionados
    const notSelected = available.filter((t) => !selected.includes(t));

    return (
        <View style={styles.container}>
            {/* Tags seleccionados (arriba, claros) */}
            {selected.length > 0 && (
                <View style={styles.tagsRow}>
                    {selected.map((type) => (
                        <View key={type} style={[styles.tag, styles.tagSelected]}>
                            <ThemedText variant="medium" size={12} color={theme.colors.text}>
                                {WORKOUT_TYPE_LABELS[type] ?? type}
                            </ThemedText>
                            <TouchableOpacity
                                onPress={() => onRemove(type)}
                                style={styles.tagRemove}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                accessibilityRole="button"
                                accessibilityLabel={`Quitar ${WORKOUT_TYPE_LABELS[type] ?? type}`}
                            >
                                <Icon
                                    name="X"
                                    size={12}
                                    color={theme.colors.textLight}
                                    backgroundColor="transparent"
                                    padding={0}
                                />
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>
            )}

            {/* Tags disponibles (abajo, opacos/gris) */}
            {notSelected.length > 0 && (
                <View style={styles.tagsRow}>
                    {notSelected.map((type) => (
                        <TouchableOpacity
                            key={type}
                            style={[styles.tag, styles.tagAvailable]}
                            onPress={() => onAdd(type)}
                            activeOpacity={0.7}
                        >
                            <Icon
                                name="Plus"
                                size={12}
                                color={theme.colors.textLight}
                                backgroundColor="transparent"
                                padding={0}
                            />
                            <ThemedText variant="medium" size={12} color={theme.colors.textLight}>
                                {WORKOUT_TYPE_LABELS[type] ?? type}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
};

export default WorkoutTagSelector;

const styles = StyleSheet.create({
    container: {
        gap: 14,
        marginBottom: 8,
    },
    tagsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    tag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 14,
    },
    tagSelected: {
        backgroundColor: theme.colors.white,
    },
    tagAvailable: {
        backgroundColor: 'rgba(0,0,0,0.06)', // gris opaco
    },
    tagRemove: {
        marginLeft: 2,
    },
});