import { ThemedText } from '@/components/ThemedText';
import { workoutService, WORKOUT_TYPE_LABELS } from '@/services/workoutService';
import { theme } from '@/theme';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';

interface WorkoutFormModalProps {
    visible: boolean;
    onClose: () => void;
    onSaved: () => void;
    dailyLogId: string;
    mode: 'create' | 'edit';
    initialData?: WorkoutLog | null;
}

export const WorkoutFormModal: React.FC<WorkoutFormModalProps> = ({
    visible,
    onClose,
    onSaved,
    dailyLogId,
    mode,
    initialData,
}) => {
    const [type, setType] = useState<WorkoutType>('upper');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (visible) {
            if (mode === 'edit' && initialData) {
                setType(initialData.type as WorkoutType);
            } else {
                setType('upper');
            }
            setSaving(false);
        }
    }, [visible, mode, initialData]);

    const handleSave = async () => {
        setSaving(true);
        try {
            if (mode === 'create') {
                await workoutService.createWorkout(dailyLogId, { type });
            } else if (mode === 'edit' && initialData) {
                await workoutService.updateWorkout(dailyLogId, initialData.id, { type });
            }
            onSaved();
            onClose();
        } catch (error: any) {
            const backendMessage = error?.response?.data?.message;
            const text = Array.isArray(backendMessage)
                ? backendMessage.join('\n')
                : backendMessage;
            Alert.alert('No se pudo guardar', text ?? 'Error desconocido. Intenta de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    if (!visible) return null;

    const typeOptions = [
        { label: 'Upper', value: 'upper' },
        { label: 'Lower', value: 'lower' },
        { label: 'Full', value: 'full' },
        { label: 'Cardio', value: 'cardio' },
        { label: 'Running', value: 'running' },
        { label: 'Spinning', value: 'spinning' },
        { label: 'Crossfit', value: 'crossfit' },
        { label: 'Hiking', value: 'hiking' },
    ];

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.backdrop} />
            </TouchableWithoutFeedback>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.keyboardView}
            >
                <View style={styles.container}>
                    <View style={styles.headerRow}>
                        <ThemedText
                            variant="semiBold"
                            size={14}
                            color={theme.colors.text}
                        >
                            {mode === 'edit' ? 'Editar entrenamiento' : 'Nuevo entrenamiento'}
                        </ThemedText>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <ThemedText variant="medium" size={12} color={theme.colors.textLight}>
                                X
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.card}>
                        <ThemedText
                            variant="medium"
                            size={11}
                            color={theme.colors.textLight}
                        >
                            Tipo de entrenamiento
                        </ThemedText>

                        <View style={styles.typeSelector}>
                            {typeOptions.map((option) => (
                                <TouchableOpacity
                                    key={option.value}
                                    style={[
                                        styles.typeOption,
                                        { backgroundColor:
                                            type === option.value ? theme.colors.primary : theme.colors.white },
                                    ]}
                                    onPress={() => setType(option.value as WorkoutType)}
                                >
                                    <ThemedText
                                        variant={type === option.value ? 'semiBold' : 'regular'}
                                        size={12}
                                        color={type === option.value ? theme.colors.white : theme.colors.text}
                                    >
                                        {option.label}
                                    </ThemedText>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
                            {saving ? (
                                <ThemedText
                                    variant="semiBold"
                                    size={13}
                                    color={theme.colors.white}
                                >
                                    <ActivityIndicator size="small" color={theme.colors.white} /> Guardando
                                </ThemedText>
                            ) : (
                                <ThemedText
                                    variant="semiBold"
                                    size={13}
                                    color={theme.colors.white}
                                >
                                    Guardar
                                </ThemedText>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    keyboardView: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    container: {
        borderRadius: 20,
        padding: 20,
        gap: 16,
        backgroundColor: theme.colors.white,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    closeButton: {
        padding: 4,
    },
    card: {
        borderRadius: 20,
        padding: 20,
        gap: 16,
        backgroundColor: theme.colors.white,
    },
    typeSelector: {
        marginBottom: 20,
    },
    typeOption: {
        padding: 12,
        borderRadius: 12,
        marginBottom: 8,
        transition: 'backgroundColor 0.2s',
    },
    saveButton: {
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.primary,
    },
});