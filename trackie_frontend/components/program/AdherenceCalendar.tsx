import { ThemedText } from '@/components/ThemedText';
import { theme } from '@/theme';
import { formatShortDate } from '@/utils/date';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Icon } from '../icon';

interface DayData {
    date: string;
    weekNumber: number;
    dailyScore: number;
    allMet: boolean;
    metricResults: Record<string, boolean>;
}

interface AdherenceCalendarProps {
    days: DayData[];
    totalWeeks: number;
}

const getScoreColor = (score: number): string => {
    if (score < 50) return '#FFF0F2';
    if (score < 75) return '#FCD7DD';
    if (score < 90) return '#FFB6C1';
    return '#FA9DAB';
};

const getScoreLabel = (score: number): string => {
    if (score === 0) return 'Perverso';
    if (score < 50) return 'Malo';
    if (score < 75) return 'Regular';
    if (score < 90) return 'Bueno';
    return 'Muy bueno';
};

const getStatusColor = (met: boolean): string => (met ? '#079C3B' : '#C11027');

const DAYS_OF_WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

// Tamaño FIJO de celda
const CELL_SIZE = 18;
const CELL_GAP = 4;
const LABEL_WIDTH = 22;
const MIN_COLUMNS = 14;

// Colores de placeholder (columna que no corresponde a una semana real)
const PLACEHOLDER_BG = '#F7F7F7';

const parseLocalDate = (dateStr: string): Date => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
};

export const AdherenceCalendar: React.FC<AdherenceCalendarProps> = ({ days, totalWeeks }) => {
    const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
    const [modalVisible, setModalVisible] = useState(false);

    // Agrupar por semana
    const weeks: DayData[][] = [];
    for (let week = 1; week <= totalWeeks; week++) {
        weeks.push(days.filter((d) => d.weekNumber === week));
    }

    // Matriz [semana][día 0..6] (0 = lunes ... 6 = domingo)
    const grid: (DayData | null)[][] = weeks.map((weekDays) => {
        const row: (DayData | null)[] = Array(7).fill(null);
        for (const d of weekDays) {
            const jsDay = parseLocalDate(d.date).getDay(); // 0 = domingo
            const idx = (jsDay + 6) % 7; // 0 = lunes
            row[idx] = d;
        }
        return row;
    });

    // Número de columnas a renderizar: al menos MIN_COLUMNS
    const columnCount = Math.max(weeks.length, MIN_COLUMNS);
    const placeholderColumns = columnCount - weeks.length;

    const handleDayPress = (day: DayData) => {
        setSelectedDay(day);
        setModalVisible(true);
    };

    const metText = (met?: boolean): string => (met ? 'Sí' : 'No');

    // ---------- Render de una celda ----------
    const renderCell = (day: DayData | null, key: string) => {
        const isEmpty = !day;
        const bgColor = isEmpty ? '#f0f0f0' : getScoreColor(day.dailyScore);
        return (
            <TouchableOpacity
                key={key}
                style={[
                    styles.dayCell,
                    {
                        width: CELL_SIZE,
                        height: CELL_SIZE,
                        borderRadius: Math.min(CELL_SIZE * 0.25, 6),
                        backgroundColor: bgColor,
                        marginRight: CELL_GAP,
                    },
                ]}
                onPress={() => day && handleDayPress(day)}
                disabled={isEmpty}
                activeOpacity={0.7}
            />
        );
    };

    // ---------- Render de una celda placeholder (columna extra) ----------
    const renderPlaceholderCell = (key: string) => (
        <View
            key={key}
            style={[
                styles.dayCell,
                {
                    width: CELL_SIZE,
                    height: CELL_SIZE,
                    borderRadius: Math.min(CELL_SIZE * 0.25, 6),
                    backgroundColor: PLACEHOLDER_BG,
                    marginRight: CELL_GAP,
                },
            ]}
        />
    );

    const contentWidth = columnCount * (CELL_SIZE + CELL_GAP);

    return (
        <View style={styles.container}>
            <View style={styles.calendarWrapper}>
                <View style={styles.calendarRow}>
                    {/* Etiquetas de días fijas */}
                    <View style={styles.fixedLabels}>
                        {DAYS_OF_WEEK.map((dayLabel, dayIndex) => (
                            <View
                                key={dayIndex}
                                style={[
                                    styles.dayLabelCell,
                                    { width: LABEL_WIDTH, height: CELL_SIZE, marginBottom: CELL_GAP },
                                ]}
                            >
                                <ThemedText
                                    variant="regular"
                                    size={9}
                                    color={theme.colors.textLight}
                                    style={styles.dayLabelText}
                                >
                                    {dayLabel}
                                </ThemedText>
                            </View>
                        ))}
                    </View>

                    {/* Zona scrolleable con celdas reales + placeholders */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        <View style={{ width: contentWidth }}>
                            {DAYS_OF_WEEK.map((_, dayIndex) => (
                                <View key={dayIndex} style={[styles.row, { marginBottom: CELL_GAP }]}>
                                    {/* Columnas reales */}
                                    {grid.map((weekRow, weekIndex) =>
                                        renderCell(weekRow[dayIndex], `${dayIndex}-w${weekIndex}`),
                                    )}
                                    {/* Columnas placeholder hasta MIN_COLUMNS */}
                                    {Array.from({ length: placeholderColumns }).map((_, i) =>
                                        renderPlaceholderCell(`${dayIndex}-p${i}`),
                                    )}
                                </View>
                            ))}
                        </View>
                    </ScrollView>
                </View>
            </View>

            {/* Leyenda */}
            <View style={styles.legendContainer}>
                <View style={styles.legendItem}>
                    <ThemedText variant="regular" size={10} color={theme.colors.textLight}>
                        Mejor
                    </ThemedText>
                    <View style={[styles.legendColor, { backgroundColor: '#FA9DAB' }]} />
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: '#FFB6C1' }]} />
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: '#FCD7DD' }]} />
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendColor, { backgroundColor: '#FFF0F2' }]} />
                </View>
                <View style={styles.legendItem}>
                    <ThemedText variant="regular" size={10} color={theme.colors.textLight}>
                        {' '}
                        Peor
                    </ThemedText>
                </View>
            </View>

            {/* Modal de detalle del día */}
            <Modal
                visible={modalVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        {selectedDay && (
                            <>
                                <View style={styles.modalHeader}>
                                    <View style={styles.scoreBadgeContainer}>
                                        <ThemedText
                                            variant="semiBold"
                                            size={12}
                                            color={theme.colors.placeholder}
                                        >
                                            {formatShortDate(selectedDay.date).toUpperCase()}
                                        </ThemedText>
                                        <View style={[styles.scoreBadge]}>
                                            <Icon
                                                name="Asterisk"
                                                size={30}
                                                color={getScoreColor(selectedDay.dailyScore)}
                                                backgroundColor="transparent"
                                                padding={0}
                                                style={styles.badgeIcon}
                                            />
                                            <View style={styles.badgeTextContainer}>
                                                <ThemedText
                                                    variant="bold"
                                                    size={16}
                                                    color={theme.colors.text}
                                                >
                                                    {selectedDay.dailyScore} (
                                                    {getScoreLabel(selectedDay.dailyScore).toLowerCase()})
                                                </ThemedText>
                                            </View>
                                        </View>
                                    </View>

                                    <TouchableOpacity
                                        onPress={() => setModalVisible(false)}
                                        style={styles.closeButton}
                                    >
                                        <Icon
                                            name="X"
                                            size={20}
                                            color={theme.colors.text}
                                            backgroundColor="transparent"
                                            padding={0}
                                        />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalDetails}>
                                    <View style={styles.modalRow}>
                                        <ThemedText variant="regular" size={13} color={theme.colors.textLight}>
                                            Calorías
                                        </ThemedText>
                                        <View style={styles.modalStatus}>
                                            <ThemedText variant="semiBold" size={13} color={theme.colors.text}>
                                                {metText(selectedDay.metricResults['calories'])}
                                            </ThemedText>
                                            <View
                                                style={[
                                                    styles.statusDot,
                                                    {
                                                        backgroundColor: getStatusColor(
                                                            selectedDay.metricResults['calories'] ?? false,
                                                        ),
                                                    },
                                                ]}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.modalRow}>
                                        <ThemedText variant="regular" size={13} color={theme.colors.textLight}>
                                            Proteína
                                        </ThemedText>
                                        <View style={styles.modalStatus}>
                                            <ThemedText variant="semiBold" size={13} color={theme.colors.text}>
                                                {metText(selectedDay.metricResults['protein'])}
                                            </ThemedText>
                                            <View
                                                style={[
                                                    styles.statusDot,
                                                    {
                                                        backgroundColor: getStatusColor(
                                                            selectedDay.metricResults['protein'] ?? false,
                                                        ),
                                                    },
                                                ]}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.modalRow}>
                                        <ThemedText variant="regular" size={13} color={theme.colors.textLight}>
                                            Pasos
                                        </ThemedText>
                                        <View style={styles.modalStatus}>
                                            <ThemedText variant="semiBold" size={13} color={theme.colors.text}>
                                                {metText(selectedDay.metricResults['steps'])}
                                            </ThemedText>
                                            <View
                                                style={[
                                                    styles.statusDot,
                                                    {
                                                        backgroundColor: getStatusColor(
                                                            selectedDay.metricResults['steps'] ?? false,
                                                        ),
                                                    },
                                                ]}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.modalRow}>
                                        <ThemedText variant="regular" size={13} color={theme.colors.textLight}>
                                            Agua
                                        </ThemedText>
                                        <View style={styles.modalStatus}>
                                            <ThemedText variant="semiBold" size={13} color={theme.colors.text}>
                                                {metText(selectedDay.metricResults['water'])}
                                            </ThemedText>
                                            <View
                                                style={[
                                                    styles.statusDot,
                                                    {
                                                        backgroundColor: getStatusColor(
                                                            selectedDay.metricResults['water'] ?? false,
                                                        ),
                                                    },
                                                ]}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.modalRow}>
                                        <ThemedText variant="regular" size={13} color={theme.colors.textLight}>
                                            Entrenamiento
                                        </ThemedText>
                                        <View style={styles.modalStatus}>
                                            <ThemedText variant="semiBold" size={13} color={theme.colors.text}>
                                                {metText(selectedDay.metricResults['workout_count'])}
                                            </ThemedText>
                                            <View
                                                style={[
                                                    styles.statusDot,
                                                    {
                                                        backgroundColor: getStatusColor(
                                                            selectedDay.metricResults['workout_count'] ?? false,
                                                        ),
                                                    },
                                                ]}
                                            />
                                        </View>
                                    </View>
                                </View>
                            </>
                        )}
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: theme.colors.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 0,
        elevation: 2,
        shadowColor: 'transparent',
    },
    calendarWrapper: {},
    calendarRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    fixedLabels: {
        zIndex: 1,
    },
    scrollContent: {
        paddingRight: 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
    },
    dayLabelCell: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayLabelText: {
        textAlign: 'center',
    },
    dayCell: {
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 0,
    },
    legendContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginTop: 5,
        gap: 2,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        height: 16,
        justifyContent: 'center',
    },
    legendColor: {
        width: 10,
        height: 10,
        borderRadius: 3,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: theme.colors.white,
        borderRadius: 16,
        padding: 20,
        width: '85%',
        maxWidth: 340,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    closeButton: {
        padding: 4,
    },
    scoreBadgeContainer: {
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    scoreBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 2,
        borderRadius: 12,
        justifyContent: 'center',
    },
    badgeIcon: {
        marginRight: 2,
    },
    badgeTextContainer: {
        alignItems: 'flex-start',
    },
    modalDetails: {
        gap: 0,
    },
    modalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
    },
    modalStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    statusDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
});

export default AdherenceCalendar;