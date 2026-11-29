import { FormInput } from '@/components/FormInput';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/ThemedText';
import { WorkoutFormModal } from '@/components/workout/WorkoutFormModal';
import { DailyLog, FormMetric, FormSchema, dailyLogService, getMetric } from '@/services/dailyLogService';
import { WorkoutLog, workoutService, WORKOUT_TYPE_LABELS } from '@/services/workoutService';
import { theme } from '@/theme';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';

// Constantes fuera del componente
const METRIC_ICONS: Record<string, string> = {
    calories: 'Flame',
    steps: 'Footprints',
    protein: 'Beef',
    water: 'Droplets',
};
const getEditableMetrics = (schema: FormSchema | null): FormMetric[] =>
    (schema?.metrics ?? []).filter(m => !m.isDerived);

const DailyLogPage: React.FC = () => {
    // --- Estado (declarado primero para que los useEffect lo vean) ---
    const router = useRouter();
    const { date: dateParam } = useLocalSearchParams<{ date?: string }>();
    const routeDate = (typeof dateParam === 'string' && dateParam) ? dateParam : undefined;

    const [initialData, setInitialData] = useState<DailyLog | undefined>(undefined);
    const [loadingInitial, setLoadingInitial] = useState(!!routeDate);
    const [initialError, setInitialError] = useState<string | null>(null);
    const [date, setDate] = useState(() => (routeDate ? parseLocalDateStr(routeDate) : new Date()));
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [schema, setSchema] = useState<FormSchema | null>(null);
    const [loadingSchema, setLoadingSchema] = useState(false);
    const [values, setValues] = useState<Record<string, number>>({});
    const [extraMetrics, setExtraMetrics] = useState<FormMetric[]>([]);
    const [showAddMetricModal, setShowAddMetricModal] = useState(false);
    const [workoutFormVisible, setWorkoutFormVisible] = useState(false);
    const [workoutModalMode, setWorkoutModalMode] = useState<'create' | 'edit'>('create');
    const [workoutInitialData, setWorkoutInitialData] = useState<WorkoutLog | null>(null);
    const [dailyLogIdForModal, setDailyLogIdForModal] = useState<string>('');
    const [saving, setSaving] = useState(false);

    // --- Efectos ---

    // Efecto 1: cargar initialData por routeDate
    useEffect(() => {
        let cancelled = false;
        setLoadingInitial(true);
        setInitialError(null);
        if (routeDate) {
            dailyLogService.getByDate(routeDate)
                .then((log) => {
                    if (!cancelled) setInitialData(log ?? undefined);
                })
                .catch((error) => {
                    if (!cancelled) {
                        console.error('Error fetching daily log:', error);
                        setInitialError('No se pudo cargar el registro.');
                    }
                })
                .finally(() => {
                    if (!cancelled) setLoadingInitial(false);
                });
        } else {
            setLoadingInitial(false);
        }
        return () => { cancelled = true; };
    }, [routeDate]);

    // Efecto 2: cargar schema
    useEffect(() => {
        let cancelled = false;
        setLoadingSchema(true);
        dailyLogService.getFormSchema()
            .then((data) => {
                if (!cancelled) setSchema(data);
            })
            .catch((error) => {
                if (!cancelled) {
                    console.error('Error loading form schema:', error);
                    if (!cancelled) setSchema(null);
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingSchema(false);
            });
        return () => { cancelled = true; };
    }, []);

    // Efecto 3: inicializar valores cuando llega schema o initialData
    useEffect(() => {
        if (!schema) return;
        const editable = getEditableMetrics(schema);
        const values: Record<string, number> = {};
        const extraMetrics: FormMetric[] = [];

        for (const metric of schema.metrics) {
            const val = initialData ? getMetric(initialData, metric.key) : 0;
            values[metric.key] = val === undefined ? NaN : val;
            if (editable.some(m => m.key === metric.key)) continue;
            if (schema.metrics.filter(m => m.isDerived).some(m => m.key === metric.key)) continue;
            extraMetrics.push({
                key: metric.key,
                label: metric.label,
                valueType: metric.valueType,
                unit: metric.unit,
                isUniversal: false,
                isDerived: false,
                target: undefined,
                direction: undefined,
            });
        }

        setValues(values);
        setExtraMetrics(extraMetrics);

        if (initialData?.date) {
            const converted = parseLocalDateStr(initialData.date);
            if (!isNaN(converted.getTime())) {
                setDate(converted);
            }
        }
    }, [schema, initialData]);

    // --- Helper functions ---

    const parseLocalDateStr = (dateString: string): Date => {
        const [year, month, day] = dateString.split('-').map(Number);
        return new Date(year, month - 1, day);
    };

    const formatDate = (date: Date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    const ensureDailyLogId = async (): Promise<string> => {
        if (initialData?.id) return initialData.id;
        const res = await dailyLogService.upsert({ date: formatDate(date), metrics: {} });
        return res.id;
    };

    const refreshLog = async () => {
        if (!routeDate) return;
        const r = await dailyLogService.getByDate(routeDate);
        setInitialData(r ?? undefined);
    };

    // --- Handlers ---

    const setNumericValue = (key: string, text: string) => {
        const converted = parseFloat(text);
        setValues(prev => ({ ...prev, [key]: isNaN(converted) ? NaN : converted }));
    };

    const setBooleanValue = (key: string, enabled: boolean) => {
        setValues(prev => ({ ...prev, [key]: enabled ? 1 : 0 }));
    };

    const handleAddMetric = (metric: FormMetric) => {
        setExtraMetrics(prev => [...prev, metric]);
        setValues(prev => ({ ...prev, [metric.key]: 0 }));
        setShowAddMetricModal(false);
    };

    const handleDateChange = (event: any, selectedDate?: Date) => {
        setShowDatePicker(false);
        if (selectedDate) {
            const y = selectedDate.getFullYear();
            const m = selectedDate.getMonth();
            const d = selectedDate.getDate();
            setDate(new Date(y, m, d));
        }
    };

    const handleOpenAddWorkout = async () => {
        const id = await ensureDailyLogId();
        setDailyLogIdForModal(id);
        setWorkoutModalMode('create');
        setWorkoutInitialData(null);
        setWorkoutFormVisible(true);
    };

    const handleOpenEditWorkout = async (workout: WorkoutLog) => {
        const id = await ensureDailyLogId();
        setDailyLogIdForModal(id);
        setWorkoutModalMode('edit');
        setWorkoutInitialData(workout);
        setWorkoutFormVisible(true);
    };

    const handleDeleteWorkout = (workout: WorkoutLog) => {
        if (!initialData?.id) return;
        Alert.alert(
            'Borrar entrenamiento',
            '¿Deseas borrar este entrenamiento?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Borrar',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await workoutService.deleteWorkout(initialData.id, workout.id);
                            await refreshLog();
                        } catch (e: any) {
                            Alert.alert('No se pudo borrar', e?.response?.data?.message ?? 'Error desconocido.');
                        }
                    }
                }
            ]
        );
    };

    const handleWorkoutSaved = async () => {
        setWorkoutFormVisible(false);
        setWorkoutInitialData(null);
        await refreshLog();
    };

    const handleSubmit = async () => {
        const metrics: Record<string, number> = {};
        for (const metric of allMetrics) {
            const raw = values[metric.key];
            metrics[metric.key] = raw === undefined || isNaN(raw) ? 0 : raw;
        }
        const dateStr = formatDate(date);
        setSaving(true);
        try {
            await dailyLogService.upsert({ date: dateStr, metrics });
            router.back();
        } catch (error: any) {
            Alert.alert('No se pudo guardar', error?.response?.data?.message ?? 'Error desconocido. Intenta de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    const goBack = () => router.back();

    // --- Cálculos ---

    const editableMetrics = getEditableMetrics(schema);
    const allMetrics = [...editableMetrics, ...extraMetrics]
        .filter((m, i, arr) => arr.findIndex(x => x.key === m.key) === i);
    const addableMetrics = (schema?.availableToAdd ?? []).filter(m =>
        !editableMetrics.some(e => e.key === m.key) && !extraMetrics.some(x => x.key === m.key));
    const showAddButton = addableMetrics.length > 0;

    // --- renderMetricRows function ---

    const renderMetricRows = (): React.ReactNode => {
        const all = allMetrics;
        return (
            <View style={styles.metricsSection}>
                {all.map((metric) => {
                    const val = values[metric.key];
                    const label = metric.label;
                    const unit = metric.unit;
                    const iconName = METRIC_ICONS[metric.key] ?? 'Flame';

                    if (metric.valueType === 'boolean') {
                        return (
                            <TouchableOpacity
                                key={metric.key}
                                style={styles.boolRow}
                                onPress={() => setBooleanValue(metric.key, !!(val ?? 0))}
                                activeOpacity={0.7}
                            >
                                <ThemedText variant="regular" size={14} color={theme.colors.text}>
                                    {label}{unit ? ` (${unit})` : ''}
                                </ThemedText>
                                <Switch
                                    value={!!val}
                                    onValueChange={(enabled: boolean) => setBooleanValue(metric.key, enabled)}
                                />
                            </TouchableOpacity>
                        );
                    } else {
                        return (
                            <TouchableOpacity
                                key={metric.key}
                                style={styles.row}
                                onPress={() => setShowAddMetricModal(false)}
                                activeOpacity={0.7}
                            >
                                <ThemedText variant="regular" size={14} color={theme.colors.text}>
                                    {label}{unit ? ` (${unit})` : ''}
                                </ThemedText>
                                <FormInput
                                    placeholder="0"
                                    value={val !== null && !isNaN(val) ? String(val) : ''}
                                    onChangeText={(text: string) => setNumericValue(metric.key, text)}
                                />
                            </TouchableOpacity>
                        );
                    }
                })}
            </View>
        );
    };

    // --- pageNavbar ---

    const pageNavbar = (
        <View style={styles.navbar}>
            <TouchableOpacity onPress={goBack} style={styles.backButton}>
                <Icon name="ArrowLeft" size={18} color={theme.colors.text} />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
                <ThemedText variant="medium" size={14} color={theme.colors.text}>
                    {routeDate ? 'Editar registro' : 'Nuevo registro'}
                </ThemedText>
            </View>
            <View style={styles.rightPlaceholder} />
        </View>
    );

    // --- Render ---

    if (loadingInitial) {
        return (
            <View style={styles.pageContainer}>
                {pageNavbar}
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
            </View>
        );
    }

    if (initialError) {
        return (
            <View style={styles.pageContainer}>
                {pageNavbar}
                <View style={styles.loadingContainer}>
                    <ThemedText variant="regular" size={14} color={theme.colors.textLight}>
                        {initialError}
                    </ThemedText>
                </View>
            </View>
        );
    }

    return (
        <>
        <View style={styles.pageContainer}>
            {pageNavbar}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView style={styles.formContainer} contentContainerStyle={styles.formContainerContent} keyboardShouldPersistTaps="handled">
                    {true && (
                        <>
                            <View style={styles.dateRow}>
                                <TouchableOpacity
                                    style={styles.dateButton}
                                    onPress={() => setShowDatePicker(true)}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.dateIconContainer}>
                                        <Icon name="Calendar" size={18} color={theme.colors.placeholder} backgroundColor="transparent" padding={0} />
                                    </View>
                                    <View style={styles.dateTextContainer}>
                                        <ThemedText variant="regular" size={14} color={theme.colors.placeholder}>
                                            {formatDate(date)}
                                        </ThemedText>
                                    </View>
                                    <Icon name="ChevronDown" size={20} color={theme.colors.placeholder} backgroundColor="transparent" padding={0} />
                                </TouchableOpacity>
                            </View>

                            {showDatePicker && (
                                <DateTimePicker
                                    value={date}
                                    mode="date"
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    onChange={handleDateChange}
                                />
                            )}
                        </>
                    )}

                    {loadingSchema && (
                        <ThemedText variant="regular" size={12} color={theme.colors.textLight} style={styles.loadingText}>
                            Cargando...
                        </ThemedText>
                    )}

                    {renderMetricRows()}

                    {showAddButton && (
                        <TouchableOpacity
                            style={styles.addMetricButton}
                            onPress={() => setShowAddMetricModal(true)}
                            activeOpacity={0.7}
                        >
                            <Icon name="Plus" size={14} color={theme.colors.placeholder} backgroundColor="transparent" padding={0} />
                            <ThemedText variant="medium" size={12} color={theme.colors.placeholder}>
                                Añadir métrica
                            </ThemedText>
                        </TouchableOpacity>
                    )}

                    <View style={styles.sectionHeader}>
                        <ThemedText variant="medium" size={11} color={theme.colors.textLight}>
                            ENTRENAMIENTOS
                        </ThemedText>
                    </View>

                    {(initialData?.workouts ?? []).length === 0 ? (
                        <ThemedText
                            variant="regular"
                            size={12}
                            color={theme.colors.textLight}
                            style={styles.workoutEmpty}
                        >
                            No has añadido entrenamientos
                        </ThemedText>
                    ) : (
                        (initialData?.workouts ?? []).map((workout) => (
                            <View key={workout.id} style={styles.workoutItem}>
                                <ThemedText variant="regular" size={14} color={theme.colors.text} style={{ flex: 1 }}>
                                    {WORKOUT_TYPE_LABELS[workout.type] ?? workout.type}
                                </ThemedText>
                                <TouchableOpacity
                                    onPress={() => handleDeleteWorkout(workout)}
                                    style={styles.removeButton}
                                    accessibilityRole="button"
                                    accessibilityLabel="Borrar entrenamiento"
                                >
                                    <Icon name="X" size={16} color={theme.colors.textLight} backgroundColor="transparent" padding={0} />
                                </TouchableOpacity>
                            </View>
                        ))
                    )}

                    <TouchableOpacity
                        style={styles.addWorkoutButton}
                        onPress={() => handleOpenAddWorkout()}
                        activeOpacity={0.7}
                    >
                        <ThemedText variant="medium" size={12} color={theme.colors.primary}>
                            Añadir entrenamiento
                        </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.submitButton, saving && styles.submitButtonDisabled]}
                        onPress={handleSubmit}
                        disabled={saving}
                        activeOpacity={0.8}
                    >
                        <ThemedText variant="semiBold" size={14} color={theme.colors.white}>
                            {saving ? 'Guardando...' : 'Guardar'}
                        </ThemedText>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>

        {/* Modal añadir métrica */}
        <Modal
            visible={showAddMetricModal}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setShowAddMetricModal(false)}
        >
            <TouchableWithoutFeedback onPress={() => setShowAddMetricModal(false)}>
                <View style={styles.backdrop} />
            </TouchableWithoutFeedback>

            <View style={styles.addMetricSheet}>
                <View style={styles.handle} />

                <ThemedText
                    variant="medium"
                    size={12}
                    color={theme.colors.textLight}
                    style={styles.title}
                >
                    AÑADIR MÉTRICA
                </ThemedText>

                <ScrollView style={styles.addMetricList} keyboardShouldPersistTaps="handled">
                    {addableMetrics.map((metric) => (
                        <TouchableOpacity
                            key={metric.key}
                            style={styles.addMetricItem}
                            onPress={() => handleAddMetric(metric)}
                            activeOpacity={0.7}
                        >
                            <Icon
                                name={(METRIC_ICONS[metric.key] ?? 'Activity') as any}
                                size={18}
                                color={theme.colors.placeholder}
                                backgroundColor="transparent"
                                padding={0}
                            />
                            <ThemedText
                                variant="regular"
                                size={14}
                                color={theme.colors.text}
                                style={styles.addMetricLabel}
                            >
                                {metric.label}{metric.unit ? ` (${metric.unit})` : ''}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setShowAddMetricModal(false)}
                    activeOpacity={0.7}
                >
                    <ThemedText variant="semiBold" size={14} color={theme.colors.textLight}>
                        Cancelar
                    </ThemedText>
                </TouchableOpacity>
            </View>
        </Modal>

        {/* Un solo WorkoutFormModal */}
        <WorkoutFormModal visible={workoutFormVisible} onClose={() => { setWorkoutFormVisible(false); setWorkoutInitialData(null); }} onSaved={handleWorkoutSaved} dailyLogId={dailyLogIdForModal} mode={workoutModalMode} initialData={workoutInitialData} />
        </>
    );
};
export default DailyLogPage;

const styles = StyleSheet.create({
    pageContainer: {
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
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    keyboardView: {
        flex: 1,
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: theme.colors.primary,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 30,
    },
    title: {
        textAlign: 'center',
        marginBottom: 20,
        letterSpacing: 1,
    },
    formContainer: {
        paddingHorizontal: 20,
    },
    formContainerContent: {
        paddingBottom: 30,
    },
    sectionHeader: {
        alignItems: 'center',
        marginVertical: 5,
        paddingVertical: 4,
    },
    workoutEmpty: {
        textAlign: 'center',
        marginBottom: 8,
    },
    workoutItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: theme.colors.white,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 8,
    },
    removeButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addWorkoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        paddingVertical: 8,
        paddingRight: 12,
        marginBottom: 4,
    },
    submitButton: {
        backgroundColor: theme.colors.primary || '#4CAF50',
        borderRadius: 20,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    loadingText: {
        textAlign: 'center',
        marginBottom: 12,
    },
    addMetricButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        paddingVertical: 8,
        paddingRight: 12,
        marginBottom: 4,
    },
    addMetricSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: theme.colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 20,
        paddingBottom: 30,
    },
    addMetricList: {
        maxHeight: 320,
    },
    addMetricItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    addMetricLabel: {
        flex: 1,
    },
    cancelButton: {
        alignItems: 'center',
        paddingVertical: 12,
        marginTop: 4,
    },
    dateRow: {
        marginBottom: 16,
    },
    dateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.white,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 12,
    },
    dateIconContainer: {
        marginRight: 10,
    },
    dateTextContainer: {
        flex: 1,
    },
    row: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    halfColumn: {
        flex: 1,
    },
    fullColumn: {
        flex: 1,
    },
    leftInput: {
        backgroundColor: theme.colors.white,
        borderTopLeftRadius: 20,
        borderBottomLeftRadius: 20,
        borderTopRightRadius: 0,
        borderBottomRightRadius: 0,
        marginRight: 6,
    },
    rightInput: {
        backgroundColor: theme.colors.white,
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: 0,
        borderTopRightRadius: 20,
        borderBottomRightRadius: 20,
        marginLeft: 6,
    },
    fullInput: {
        backgroundColor: theme.colors.white,
        borderRadius: 20,
        marginLeft: 0,
        marginRight: 0,
    },
    boolRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: theme.colors.background,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginBottom: 12,
    },
    metricsSection: {
        padding: 16,
    },
});
