import { StatCard } from '@/components/home/StatCard';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const programBg = require('@/assets/stats_bg.jpg');
const routinesBg = require('@/assets/stats_bg.jpg');

interface StatsOverviewProps {
    programScore?: number;
    programWeeksRemaining?: number;
    programTotalWeeks?: number;
    workoutsThisWeek?: number;
    onProgramPress?: () => void;
    leftComponent?: React.ReactNode;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({
    programScore = 0,
    programWeeksRemaining = 0,
    programTotalWeeks = 0,
    workoutsThisWeek = 0,
    onProgramPress,
    leftComponent,
}) => {
    const programSubtitle = (programScore === 0 && programWeeksRemaining === 0)
        ? 'Sin programa activo'
        : `${programWeeksRemaining} ${programWeeksRemaining === 1 ? 'semana restante' : 'semanas restantes'}`;

    return (
        <View style={styles.container}>
            {/* Lado izquierdo - componente opcional */}
            <View style={styles.leftContainer}>
                {leftComponent || <View style={styles.emptySpace} />}
            </View>

            {/* Lado derecho - tarjetas */}
            <View style={styles.rightContainer}>
                <View style={styles.cardWrapper}>
                    <StatCard
                        title="Programa"
                        value={Math.round(programScore)}
                        unit="puntos"
                        subtitle={programSubtitle}
                        backgroundImage={programBg}
                        onPress={onProgramPress}
                        headerIcon="Target"
                    />
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        marginTop: 16,
    },
    leftContainer: {
        flex: 1,
        minHeight: 'auto',
    },
    rightContainer: {
        flex: 1,
        gap: 16,
    },
    cardWrapper: {
        width: '100%',
        height: 'auto'
    },
    emptySpace: {
        flex: 1,
        backgroundColor: 'transparent',
    },
});
