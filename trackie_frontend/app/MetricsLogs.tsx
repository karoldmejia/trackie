import { SwipeableCard } from '@/components/common/SwipeableCard';
import { CreateMetricModal } from '@/components/home/CreateMetricModal';
import { Icon } from '@/components/icon';
import { EditMetricModal } from '@/components/metric/EditMetricModal';
import { ThemedText } from '@/components/ThemedText';
import { MetricTypeItem, metricService } from '@/services/metricService';
import { theme } from '@/theme';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

const MetricsLogs: React.FC = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [metrics, setMetrics] = useState<MetricTypeItem[]>([]);
    const [createVisible, setCreateVisible] = useState(false);
    const [editingMetric, setEditingMetric] = useState<MetricTypeItem | null>(null);
    const [editVisible, setEditVisible] = useState(false);

    const fetchMetrics = useCallback(async () => {
        try {
            const data = await metricService.listMetricTypes({ includeDerived: true, active: false });
            setMetrics(data);
        } catch (error) {
            console.error('Error fetching metrics:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchMetrics();
        setRefreshing(false);
    }, [fetchMetrics]);

    useEffect(() => {
        fetchMetrics();
    }, [fetchMetrics]);

    const handleEditPress = (metric: MetricTypeItem) => {
        setEditingMetric(metric);
        setEditVisible(true);
    };

    const handleGoBack = () => {
        router.back();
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
                            Métricas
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
                        Métricas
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
                {metrics.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Icon
                            name="Package"
                            size={48}
                            color={theme.colors.textLight}
                            backgroundColor="transparent"
                            padding={0}
                        />
                        <ThemedText variant="regular" size={14} color={theme.colors.textLight}>
                            No hay métricas creadas aún
                        </ThemedText>
                    </View>
                ) : (
                    <View style={styles.listContainer}>
                        {metrics.map((metric) => (
                            <SwipeableCard
                                key={metric.id}
                                onEdit={() => handleEditPress(metric)}
                            >
                                <View
                                    style={[
                                        styles.metricCard,
                                        !metric.isActive && styles.metricCardInactive,
                                    ]}
                                >
                                    {/* Zona izquierda: icono + nombre */}
                                    <View style={styles.metricLeft}>
                                        <Icon
                                            name={metric.isUniversal ? 'Globe' : 'MapPin'}
                                            size={18}
                                            color={theme.colors.placeholder}
                                            backgroundColor={theme.colors.background}
                                            borderRadius={20}
                                            padding={8}
                                        />
                                        <ThemedText
                                            variant="medium"
                                            size={13}
                                            color={theme.colors.text}
                                        >
                                            {metric.label}
                                        </ThemedText>
                                    </View>

                                    {/* Zona derecha: derivada arriba, unidad debajo */}
                                    <View style={styles.metricRight}>
                                        {metric.isDerived && (
                                            <View style={styles.derivedBadge}>
                                                <ThemedText
                                                    variant="semiBold"
                                                    size={10}
                                                    color={theme.colors.textLight}
                                                >
                                                    DERIVADA
                                                </ThemedText>
                                            </View>
                                        )}
                                        {metric.unit ? (
                                            <ThemedText
                                                variant="semiBold"
                                                size={11}
                                                color={theme.colors.textLight}
                                                style={styles.unitText}
                                            >
                                                {metric.unit.toUpperCase()}
                                            </ThemedText>
                                        ) : null}
                                    </View>
                                </View>
                            </SwipeableCard>
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* FAB: crear métrica */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => setCreateVisible(true)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Crear métrica"
            >
                <Icon name="Plus" size={24} color={theme.colors.white} backgroundColor="transparent" padding={0} />
            </TouchableOpacity>

            <CreateMetricModal
                visible={createVisible}
                onClose={() => setCreateVisible(false)}
                onCreated={fetchMetrics}
            />

            <EditMetricModal
                visible={editVisible}
                metric={editingMetric}
                onClose={() => {
                    setEditVisible(false);
                    setEditingMetric(null);
                }}
                onSaved={fetchMetrics}
            />
        </View>
    );
};

export default MetricsLogs;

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
    metricCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        backgroundColor: theme.colors.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 8,
        elevation: 2,
        shadowColor: 'transparent',
    },
    metricCardInactive: {
        opacity: 0.5,
    },
    metricLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flexShrink: 1,
    },
    metricRight: {
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: 4,
        flexShrink: 0,
    },
    derivedBadge: {
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 2,
        backgroundColor: theme.colors.background,
    },
    unitText: {
        letterSpacing: 0.5,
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
});