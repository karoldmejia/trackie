import { SwipeableCard } from '@/components/common/SwipeableCard';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/ThemedText';
import { BlockFormModal } from '@/components/workout/BlockFormModal';
import { RoutineFormModal } from '@/components/workout/RoutineFormModal';
import {
    WorkoutBlockTemplate,
    WorkoutRoutine,
    WorkoutTemplate,
    workoutService,
} from '@/services/workoutService';
import { theme } from '@/theme';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

const KIND_LABELS: Record<string, string> = {
    warmup: 'Warmup',
    interval: 'Interval',
    strength: 'Strength',
    cooldown: 'Cooldown',
    other: 'Otro',
};

const plannedSummary = (block: WorkoutBlockTemplate): string => {
    const roundsLabel = block.rounds === 1 ? '1 ronda' : `${block.rounds} rondas`;
    switch (block.metricType) {
        case 'distance':
            return `${roundsLabel} × ${block.targetDistanceMeters ?? 0} km`;
        case 'duration':
            return `${roundsLabel} × ${block.targetDurationSeconds ?? 0} min`;
        case 'reps':
            return `${roundsLabel} × ${block.targetReps ?? 0} reps`;
        default:
            return roundsLabel;
    }
};

type ExpandedTemplate = WorkoutTemplate & { blockTemplates: WorkoutBlockTemplate[] };

const WorkoutRoutinesLogs: React.FC = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
    const [workoutCounts, setWorkoutCounts] = useState<Record<string, number>>({});
    const [routineModalVisible, setRoutineModalVisible] = useState(false);
    const [routineModalMode, setRoutineModalMode] = useState<'create' | 'edit'>('create');
    const [editingRoutine, setEditingRoutine] = useState<WorkoutRoutine | null>(null);

    // Dropdown: rutina expandida + datos cargados bajo demanda
    const [expandedRoutineId, setExpandedRoutineId] = useState<string | null>(null);
    const [expandedData, setExpandedData] = useState<ExpandedTemplate[] | null>(null);
    const [loadingExpanded, setLoadingExpanded] = useState(false);
    const [expandedError, setExpandedError] = useState<string | null>(null);

    // Edición de bloque (tap → BlockFormModal)
    const [blockModalVisible, setBlockModalVisible] = useState(false);
    const [editingBlock, setEditingBlock] = useState<WorkoutBlockTemplate | null>(null);
    const [editingBlockWorkoutId, setEditingBlockWorkoutId] = useState<string | null>(null);
    const [reordering, setReordering] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const data = await workoutService.listRoutines();
            setRoutines(data);

            const counts = await Promise.all(
                data.map(async (routine) => {
                    try {
                        const templates = await workoutService.listTemplates(routine.id);
                        return [routine.id, templates.length] as const;
                    } catch {
                        return [routine.id, 0] as const;
                    }
                }),
            );
            setWorkoutCounts(Object.fromEntries(counts));
        } catch (error) {
            console.error('Error fetching routines:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchData();
        if (expandedRoutineId) {
            await loadExpanded(expandedRoutineId);
        }
        setRefreshing(false);
    }, [fetchData, expandedRoutineId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Carga templates + bloques de una rutina (único endpoint que trae bloques: listBlockTemplates)
    const loadExpanded = useCallback(async (routineId: string) => {
        setLoadingExpanded(true);
        setExpandedError(null);
        try {
            const templates = await workoutService.listTemplates(routineId);
            const withBlocks: ExpandedTemplate[] = await Promise.all(
                templates.map(async (t) => {
                    try {
                        const blocks = await workoutService.listBlockTemplates(t.id);
                        return {
                            ...t,
                            blockTemplates: [...(blocks ?? [])].sort((a, b) => a.order - b.order),
                        };
                    } catch {
                        return { ...t, blockTemplates: [] };
                    }
                }),
            );
            setExpandedData(withBlocks);
        } catch (error) {
            console.error('Error loading expanded routine:', error);
            setExpandedError('No se pudieron cargar los bloques');
            setExpandedData([]);
        } finally {
            setLoadingExpanded(false);
        }
    }, []);

    const handleRoutinePress = async (routineId: string) => {
        if (expandedRoutineId === routineId) {
            // Colapsar
            setExpandedRoutineId(null);
            setExpandedData(null);
            setExpandedError(null);
            return;
        }
        setExpandedRoutineId(routineId);
        setExpandedData(null);
        await loadExpanded(routineId);
    };

    const handleOpenCreate = () => {
        setRoutineModalMode('create');
        setEditingRoutine(null);
        setRoutineModalVisible(true);
    };

    const handleOpenEdit = (routine: WorkoutRoutine) => {
        setRoutineModalMode('edit');
        setEditingRoutine(routine);
        setRoutineModalVisible(true);
    };

    const handleDeleteRoutine = (routine: WorkoutRoutine) => {
        Alert.alert(
            'Borrar rutina',
            `Se borrarán la rutina "${routine.name}" y sus workouts/bloques. Esta acción no se puede deshacer.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Borrar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await workoutService.deleteRoutine(routine.id);
                            if (expandedRoutineId === routine.id) {
                                setExpandedRoutineId(null);
                                setExpandedData(null);
                            }
                            await fetchData();
                        } catch (error: any) {
                            const backendMessage = error?.response?.data?.message;
                            const text = Array.isArray(backendMessage) ? backendMessage.join('\n') : backendMessage;
                            Alert.alert('No se pudo borrar', text ?? 'Error desconocido. Intenta de nuevo.');
                        }
                    },
                },
            ],
        );
    };

    const handleGoBack = () => {
        router.back();
    };

    // Tap en bloque → abrir BlockFormModal en modo edición
    const handleBlockPress = (workoutId: string, block: WorkoutBlockTemplate) => {
        setEditingBlockWorkoutId(workoutId);
        setEditingBlock(block);
        setBlockModalVisible(true);
    };

    // Long-press 2s en bloque → confirmar borrado
    const handleDeleteBlock = (block: WorkoutBlockTemplate) => {
        Alert.alert(
            'Borrar bloque',
            `¿Deseas borrar el bloque "${block.name}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Borrar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await workoutService.deleteBlockTemplate(block.id);
                            if (expandedRoutineId) {
                                await loadExpanded(expandedRoutineId);
                            }
                        } catch (error: any) {
                            const backendMessage = error?.response?.data?.message;
                            const text = Array.isArray(backendMessage) ? backendMessage.join('\n') : backendMessage;
                            Alert.alert('No se pudo borrar', text ?? 'Error desconocido. Intenta de nuevo.');
                        }
                    },
                },
            ],
        );
    };

    // Reordenar: swap de order con el vecino (optimistic + persist + revert)
    const handleMoveBlock = async (
        templateId: string,
        block: WorkoutBlockTemplate,
        direction: 'up' | 'down',
    ) => {
        if (!expandedData || reordering) return;

        const template = expandedData.find((t) => t.id === templateId);
        if (!template) return;

        const ordered = [...template.blockTemplates].sort((a, b) => a.order - b.order);
        const index = ordered.findIndex((b) => b.id === block.id);
        const neighborIndex = direction === 'up' ? index - 1 : index + 1;
        if (index < 0 || neighborIndex < 0 || neighborIndex >= ordered.length) return;

        const neighbor = ordered[neighborIndex];
        const hasDuplicateOrders = new Set(ordered.map((b) => b.order)).size !== ordered.length;

        const base = hasDuplicateOrders
            ? ordered.map((b, i) => ({ ...b, order: i + 1 }))
            : ordered;
        const currentNorm = base[index];
        const neighborNorm = base[neighborIndex];

        const swapped = base
            .map((b) =>
                b.id === currentNorm.id
                    ? { ...b, order: neighborNorm.order }
                    : b.id === neighborNorm.id
                        ? { ...b, order: currentNorm.order }
                        : b,
            )
            .sort((a, b) => a.order - b.order);

        const previousData = expandedData;
        setExpandedData(
            expandedData.map((t) =>
                t.id === templateId ? { ...t, blockTemplates: swapped } : t,
            ),
        );
        setReordering(true);

        const toPersist = hasDuplicateOrders
            ? swapped
            : swapped.filter((b) => b.id === currentNorm.id || b.id === neighborNorm.id);

        try {
            await Promise.all(
                toPersist.map((b) => workoutService.updateBlockTemplate(b.id, { order: b.order })),
            );
        } catch (error: any) {
            setExpandedData(previousData);
            const backendMessage = error?.response?.data?.message;
            const text = Array.isArray(backendMessage) ? backendMessage.join('\n') : backendMessage;
            Alert.alert('No se pudo reordenar', text ?? 'Error desconocido. Intenta de nuevo.');
        } finally {
            setReordering(false);
        }
    };

    const handleBlockSaved = async () => {
        setBlockModalVisible(false);
        setEditingBlock(null);
        setEditingBlockWorkoutId(null);
        if (expandedRoutineId) {
            await loadExpanded(expandedRoutineId);
        }
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.navbar}>
                    <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
                        <Icon name="ArrowLeft" size={18} color={theme.colors.text} />
                    </TouchableOpacity>
                    <View style={styles.titleContainer}>
                        <ThemedText variant="medium" size={14} color={theme.colors.text}>
                            Rutinas
                        </ThemedText>
                    </View>
                    <View style={styles.rightPlaceholder} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.navbar}>
                <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
                    <Icon name="ArrowLeft" size={18} color={theme.colors.text} />
                </TouchableOpacity>
                <View style={styles.titleContainer}>
                    <ThemedText variant="medium" size={14} color={theme.colors.text}>
                        Rutinas
                    </ThemedText>
                </View>
                <View style={styles.rightPlaceholder} />
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                {routines.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Icon
                            name="Package"
                            size={48}
                            color={theme.colors.textLight}
                            backgroundColor="transparent"
                            padding={0}
                        />
                        <ThemedText variant="regular" size={14} color={theme.colors.textLight}>
                            No hay rutinas creadas aún
                        </ThemedText>
                    </View>
                ) : (
                    <View style={styles.listContainer}>
                        {routines.map((routine) => {
                            const isExpanded = expandedRoutineId === routine.id;
                            return (
                                <SwipeableCard
                                    key={routine.id}
                                    onEdit={() => handleOpenEdit(routine)}
                                    onDelete={() => handleDeleteRoutine(routine)}
                                >
                                    <View style={styles.routineCard}>
                                        <TouchableOpacity
                                            style={styles.card}
                                            onPress={() => handleRoutinePress(routine.id)}
                                            activeOpacity={0.8}
                                        >
                                            <View style={styles.cardTop}>
                                                <View style={styles.cardInfo}>
                                                    <ThemedText variant="semiBold" size={15} color={theme.colors.text}>
                                                        {routine.name}
                                                    </ThemedText>
                                                    <ThemedText variant="regular" size={11} color={theme.colors.textLight}>
                                                        {workoutCounts[routine.id] ?? 0} workout{(workoutCounts[routine.id] ?? 0) === 1 ? '' : 's'}
                                                    </ThemedText>
                                                </View>
                                                <View style={styles.cardActions}>
                                                    {!routine.isActive && (
                                                        <View style={styles.inactiveBadge}>
                                                            <ThemedText variant="medium" size={10} color={theme.colors.white}>
                                                                Inactiva
                                                            </ThemedText>
                                                        </View>
                                                    )}
                                                    <Icon
                                                        name={isExpanded ? 'ChevronDown' : 'ChevronRight'}
                                                        size={18}
                                                        color={theme.colors.textLight}
                                                        backgroundColor="transparent"
                                                        padding={0}
                                                    />
                                                </View>
                                            </View>
                                        </TouchableOpacity>

                                        {/* Dropdown: solo si está expandida */}
                                        {isExpanded && (
                                            <View style={styles.blocksSection}>
                                                {loadingExpanded && (
                                                    <View style={styles.dropdownLoading}>
                                                        <ActivityIndicator size="small" color={theme.colors.primary} />
                                                    </View>
                                                )}

                                                {!loadingExpanded && expandedError && (
                                                    <View style={styles.dropdownError}>
                                                        <ThemedText variant="regular" size={12} color={theme.colors.textLight}>
                                                            {expandedError}
                                                        </ThemedText>
                                                        <TouchableOpacity
                                                            onPress={() => loadExpanded(routine.id)}
                                                            style={styles.retryButton}
                                                        >
                                                            <ThemedText variant="medium" size={12} color={theme.colors.primary}>
                                                                Reintentar
                                                            </ThemedText>
                                                        </TouchableOpacity>
                                                    </View>
                                                )}

                                                {!loadingExpanded && !expandedError && expandedData && expandedData.length === 0 && (
                                                    <ThemedText variant="regular" size={12} color={theme.colors.textLight} style={styles.dropdownEmpty}>
                                                        Esta rutina no tiene workouts aún
                                                    </ThemedText>
                                                )}

                                                {!loadingExpanded && !expandedError && expandedData && expandedData.map((template) => (
                                                    <View key={template.id} style={styles.templateGroup}>
                                                        <ThemedText variant="semiBold" size={12} color={theme.colors.textLight} style={styles.templateTitle}>
                                                            {template.name}
                                                        </ThemedText>
                                                        {template.blockTemplates.length === 0 ? (
                                                            <ThemedText variant="regular" size={11} color={theme.colors.textLight}>
                                                                Sin bloques
                                                            </ThemedText>
                                                        ) : (
                                                            template.blockTemplates.map((block, blockIndex) => (
                                                                <TouchableOpacity
                                                                    key={block.id}
                                                                    style={styles.blockItem}
                                                                    onPress={() => handleBlockPress(template.id, block)}
                                                                    onLongPress={() => handleDeleteBlock(block)}
                                                                    delayLongPress={2000}
                                                                    activeOpacity={0.7}
                                                                >
                                                                    <View style={styles.blockContent}>
                                                                        <View style={styles.blockInfo}>
                                                                            <ThemedText variant="semiBold" size={13} color={theme.colors.text}>
                                                                                {block.name}
                                                                            </ThemedText>
                                                                            <View style={styles.blockMetaRow}>
                                                                                <View style={styles.kindBadge}>
                                                                                    <ThemedText variant="medium" size={10} color={theme.colors.textLight}>
                                                                                        {KIND_LABELS[block.kind] ?? block.kind}
                                                                                    </ThemedText>
                                                                                </View>
                                                                                <ThemedText variant="regular" size={11} color={theme.colors.textLight}>
                                                                                    {plannedSummary(block)}
                                                                                </ThemedText>
                                                                            </View>
                                                                        </View>
                                                                        <View style={styles.reorderButtons}>
                                                                            <TouchableOpacity
                                                                                style={styles.reorderButton}
                                                                                onPress={() => handleMoveBlock(template.id, block, 'up')}
                                                                                disabled={reordering || blockIndex === 0}
                                                                                accessibilityRole="button"
                                                                                accessibilityLabel="Subir bloque"
                                                                            >
                                                                                <Icon
                                                                                    name="ChevronUp"
                                                                                    size={18}
                                                                                    color={reordering || blockIndex === 0 ? theme.colors.placeholder : theme.colors.text}
                                                                                    backgroundColor="transparent"
                                                                                    padding={0}
                                                                                />
                                                                            </TouchableOpacity>
                                                                            <TouchableOpacity
                                                                                style={styles.reorderButton}
                                                                                onPress={() => handleMoveBlock(template.id, block, 'down')}
                                                                                disabled={reordering || blockIndex === template.blockTemplates.length - 1}
                                                                                accessibilityRole="button"
                                                                                accessibilityLabel="Bajar bloque"
                                                                            >
                                                                                <Icon
                                                                                    name="ChevronDown"
                                                                                    size={18}
                                                                                    color={reordering || blockIndex === template.blockTemplates.length - 1 ? theme.colors.placeholder : theme.colors.text}
                                                                                    backgroundColor="transparent"
                                                                                    padding={0}
                                                                                />
                                                                            </TouchableOpacity>
                                                                        </View>
                                                                    </View>
                                                                </TouchableOpacity>
                                                            ))
                                                        )}
                                                    </View>
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                </SwipeableCard>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            {/* FAB: crear rutina */}
            <TouchableOpacity
                style={styles.fab}
                onPress={handleOpenCreate}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Crear rutina"
            >
                <Icon name="Plus" size={24} color={theme.colors.white} backgroundColor="transparent" padding={0} />
            </TouchableOpacity>

            <RoutineFormModal
                visible={routineModalVisible}
                onClose={() => setRoutineModalVisible(false)}
                onSaved={fetchData}
                mode={routineModalMode}
                initialData={editingRoutine}
            />

            {/* Modal de edición de bloque (tap en bloque) */}
            <BlockFormModal
                visible={blockModalVisible}
                onClose={() => {
                    setBlockModalVisible(false);
                    setEditingBlock(null);
                    setEditingBlockWorkoutId(null);
                }}
                onSaved={handleBlockSaved}
                workoutId={editingBlockWorkoutId ?? ''}
                mode="edit"
                initialData={editingBlock}
            />
        </View>
    );
};

export default WorkoutRoutinesLogs;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    navbar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 70,
        paddingHorizontal: 20,
        backgroundColor: 'transparent',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
    },
    rightPlaceholder: {
        width: 40,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingBottom: 100,
    },
    emptyContainer: {
        marginTop: 60,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    listContainer: {
        marginTop: 16,
        marginBottom: 16,
    },
    routineCard: {
        backgroundColor: theme.colors.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 8,
        elevation: 2,
        shadowColor: 'transparent',
    },
    card: {
        backgroundColor: theme.colors.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 8,
        elevation: 2,
        shadowColor: 'transparent',
    },
    cardTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    cardInfo: {
        flex: 1,
        gap: 2,
    },
    cardActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    inactiveBadge: {
        backgroundColor: theme.colors.placeholder,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 30,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
        shadowColor: 'transparent',
    },
    blocksSection: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: theme.colors.placeholder,
    },
    dropdownLoading: {
        paddingVertical: 16,
        alignItems: 'center',
    },
    dropdownError: {
        paddingVertical: 12,
        alignItems: 'center',
        gap: 8,
    },
    retryButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    dropdownEmpty: {
        textAlign: 'center',
        paddingVertical: 12,
    },
    templateGroup: {
        marginBottom: 12,
        gap: 6,
    },
    templateTitle: {
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    blockItem: {
        backgroundColor: theme.colors.background,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    blockContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    blockInfo: {
        flex: 1,
        gap: 4,
    },
    blockMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    kindBadge: {
        backgroundColor: theme.colors.white,
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 2,
    },
    reorderButtons: {
        flexDirection: 'row',
        gap: 2,
    },
    reorderButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
});