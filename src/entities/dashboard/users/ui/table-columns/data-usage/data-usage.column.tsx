import { Badge, Box, Group, Progress, Stack, Text, Tooltip } from '@mantine/core'
import { RESET_PERIODS } from '@remnawave/backend-contract'
import { useTranslation } from 'react-i18next'

import { prettifyBytesUtil } from '@shared/utils/bytes'
import { getEffectiveUserTraffic } from '@shared/utils/traffic-limits'

import { IProps } from '@entities/dashboard/users/ui/table-columns/username/interface'

export function DataUsageColumnEntity(props: IProps) {
    const { t } = useTranslation()

    const { user } = props

    const trafficLimits = user.trafficLimits ?? []
    const effective = getEffectiveUserTraffic(user)
    const usedBytes = effective.effectiveUsedBytes
    const limitBytes = effective.effectiveLimitBytes
    const lifetimeBytes = user.userTraffic.lifetimeUsedTrafficBytes
    const isUnlimited = limitBytes === 0
    const percentage = isUnlimited ? 0 : (usedBytes * 100) / limitBytes

    const strategy = {
        [RESET_PERIODS.MONTH]: t('data-usage.column.monthly'),
        [RESET_PERIODS.WEEK]: t('data-usage.column.weekly'),
        [RESET_PERIODS.DAY]: t('data-usage.column.daily'),
        [RESET_PERIODS.MONTH_ROLLING]: `${t('data-usage.column.monthly')} ↻`,
        [RESET_PERIODS.NO_RESET]: '∞'
    }[user.trafficLimitStrategy]

    const prettyUsedData = prettifyBytesUtil(usedBytes) || '0 B'
    const prettyLifetimeData = prettifyBytesUtil(lifetimeBytes) || '0 B'
    const maxData = isUnlimited ? '∞' : prettifyBytesUtil(limitBytes) || '∞'
    const showBaseInTooltip = user.trafficLimitBytes > 0 || user.userTraffic.usedTrafficBytes > 0
    const baseUsed = prettifyBytesUtil(user.userTraffic.usedTrafficBytes) || '0 B'
    const baseMax =
        user.trafficLimitBytes <= 0 ? '∞' : prettifyBytesUtil(user.trafficLimitBytes) || '0 B'
    const isBaseLimited =
        user.trafficLimitBytes > 0 && user.userTraffic.usedTrafficBytes >= user.trafficLimitBytes

    const getProgressColor = () => {
        if (isUnlimited) return 'teal'
        if (percentage > 95) return 'red'
        if (percentage > 80) return 'yellow.4'
        return 'teal'
    }

    return (
        <Box miw={300}>
            <Group justify="space-between">
                <Text c="red.5" fw={700} fz="xs">
                    {percentage.toFixed(2)}%
                    <Text c="dimmed" component="span" fz="xs">
                        {' '}
                        {strategy}
                    </Text>
                </Text>
                <Text c="teal.5" fw={700} fz="xs">
                    <Text c="dimmed" component="span" fw={550} fz="xs" size="xs">
                        Σ {prettyLifetimeData}
                    </Text>{' '}
                    {Math.max(0, 100 - percentage).toFixed(2)}%
                </Text>
            </Group>
            <Progress
                color={getProgressColor()}
                radius="xs"
                size="md"
                value={isUnlimited ? 100 : Math.min(100, percentage)}
            />

            <Group gap="xs" justify="space-between" mt={2}>
                <Text c="dimmed" fw={550} size="xs">
                    {prettyUsedData}
                </Text>

                <Group gap={6} wrap="nowrap">
                    {trafficLimits.length > 0 && (
                        <Tooltip
                            label={
                                <Stack gap={2}>
                                    {showBaseInTooltip && (
                                        <Text c={isBaseLimited ? 'red.4' : undefined} size="xs">
                                            {t('traffic-limits-card.base-limit-name')}: {baseUsed} /{' '}
                                            {baseMax}
                                            {isBaseLimited
                                                ? ` [${t('traffic-limits-card.limited')}]`
                                                : ''}
                                        </Text>
                                    )}
                                    {trafficLimits.map((limit) => {
                                        const limitUsed =
                                            prettifyBytesUtil(limit.usedTrafficBytes) || '0 B'
                                        const limitMax =
                                            limit.trafficLimitBytes <= 0
                                                ? '∞'
                                                : prettifyBytesUtil(limit.trafficLimitBytes) ||
                                                  '0 B'

                                        return (
                                            <Text
                                                c={limit.isLimited ? 'red.4' : undefined}
                                                key={limit.uuid}
                                                size="xs"
                                            >
                                                {limit.categoryName}: {limitUsed} / {limitMax}
                                                {limit.isLimited
                                                    ? ` [${t('traffic-limits-card.limited')}]`
                                                    : ''}
                                            </Text>
                                        )
                                    })}
                                </Stack>
                            }
                            multiline
                            withArrow
                        >
                            <Badge
                                color={effective.hasLimitedCategory ? 'orange' : 'cyan'}
                                size="xs"
                                style={{ cursor: 'help' }}
                                variant="light"
                            >
                                {trafficLimits.length}x
                            </Badge>
                        </Tooltip>
                    )}

                    <Text c="dimmed" fw={550} size="xs">
                        {maxData}
                    </Text>
                </Group>
            </Group>
        </Box>
    )
}
