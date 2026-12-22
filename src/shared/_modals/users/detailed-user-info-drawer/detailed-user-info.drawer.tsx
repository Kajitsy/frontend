import NiceModal, { useModal } from '@ebay/nice-modal-react'
import {
    ActionIcon,
    Badge,
    DataList,
    Drawer,
    Group,
    Paper,
    Progress,
    Stack,
    Text,
    Tooltip
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { UserStatusBadge } from '@widgets/dashboard/users/user-status-badge'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    PiArrowsDownUpDuotone,
    PiCalendarDotDuotone,
    PiClockCounterClockwiseDuotone,
    PiClockDuotone,
    PiNetworkDuotone,
    PiTagDuotone,
    PiUserDuotone
} from 'react-icons/pi'
import { TbGauge } from 'react-icons/tb'

import { useNiceMantineModal } from '@shared/_modals/use-nice-modal'
import { useGetUserById, useResetUserTrafficLimit } from '@shared/api/hooks'
import { resetDataStrategy } from '@shared/constants/forms'
import { CopyableDataListItem } from '@shared/ui/copyable-field/copyable-data-list-item'
import { LoaderModalShared } from '@shared/ui/loader-modal'
import { BaseOverlayHeader } from '@shared/ui/overlays/base-overlay-header'
import { SectionCard } from '@shared/ui/section-card'
import { prettifyBytesUtil } from '@shared/utils/bytes'
import { formatTimeUtil } from '@shared/utils/time-utils'
import { getEffectiveUserTraffic } from '@shared/utils/traffic-limits'

interface IProps {
    userId: number
}

export const DetailedUserInfoDrawer = NiceModal.create((props: IProps) => {
    const { userId } = props

    const modal = useModal()
    const { modalProps } = useNiceMantineModal({
        modal,
        drawer: true
    })

    const { t, i18n } = useTranslation()

    const { data: user, isLoading: isUserLoading } = useGetUserById({
        route: {
            userId: userId
        }
    })

    const [resettingTarget, setResettingTarget] = useState<null | string>(null)
    const { mutate: resetTrafficLimit } = useResetUserTrafficLimit()

    const strategyLabels = useMemo(() => {
        const map = new Map<string, string>()
        for (const item of resetDataStrategy(t)) {
            map.set(item.value, item.label)
        }
        return map
    }, [t])

    const effectiveTraffic = useMemo(() => (user ? getEffectiveUserTraffic(user) : null), [user])
    const trafficLimits = user?.trafficLimits ?? []

    const handleResetLimit = (categoryUuid: null | string, name: string) => {
        if (!user) return

        const targetKey = categoryUuid ?? 'base'

        modals.openConfirmModal({
            title: t('traffic-limits-card.reset-limit-confirm-title'),
            children: (
                <Text size="sm">
                    {t('traffic-limits-card.reset-limit-confirm-description', { name })}
                </Text>
            ),
            labels: {
                confirm: t('common.action.reset'),
                cancel: t('common.action.cancel')
            },
            confirmProps: { color: 'red', variant: 'soft' },
            cancelProps: { variant: 'subtle' },
            centered: true,
            onConfirm: () => {
                setResettingTarget(targetKey)
                resetTrafficLimit(
                    {
                        route: { userId: user.id },
                        variables: { categoryUuid }
                    },
                    {
                        onSettled: () => setResettingTarget(null)
                    }
                )
            }
        })
    }

    const getProgressColor = (isLimited: boolean, isUnlimited: boolean, percentage: number) => {
        if (isLimited) return 'red'
        if (isUnlimited) return 'teal'
        if (percentage > 95) return 'red'
        if (percentage > 80) return 'yellow.4'
        return 'teal'
    }

    return (
        <Drawer
            {...modalProps}
            padding="lg"
            position="right"
            size="lg"
            title={
                <BaseOverlayHeader
                    iconColor="blue"
                    IconComponent={PiUserDuotone}
                    iconVariant="soft"
                    title={t('detailed-user-info-drawer.widget.detailed-user-info')}
                />
            }
        >
            {isUserLoading && <LoaderModalShared mih="80vh" />}

            {!isUserLoading && user && effectiveTraffic && (
                <Stack gap="md">
                    <SectionCard.Root>
                        <SectionCard.Section>
                            <Group align="center" justify="space-between">
                                <BaseOverlayHeader
                                    iconColor="blue"
                                    IconComponent={PiUserDuotone}
                                    iconVariant="soft"
                                    title={t('detailed-user-info-drawer.widget.user-information')}
                                />

                                <Group gap="xs">
                                    <UserStatusBadge
                                        h={28}
                                        key="view-user-status-badge"
                                        size="lg"
                                        status={user.status}
                                    />
                                </Group>
                            </Group>
                        </SectionCard.Section>
                        <SectionCard.Section>
                            <DataList withDivider orientation="vertical">
                                <CopyableDataListItem label="ID" monospace value={user.id} />

                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.short-uuid')}
                                    monospace
                                    value={user.shortUuid}
                                />
                                <CopyableDataListItem
                                    label={t('common.field.username')}
                                    value={user.username}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.email')}
                                    value={user.email}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.telegram-id')}
                                    monospace
                                    value={user.telegramId}
                                />
                                <CopyableDataListItem
                                    label={t('common.field.description')}
                                    value={user.description}
                                />
                                <CopyableDataListItem
                                    label={t('common.field.tag')}
                                    value={user.tag}
                                />
                            </DataList>
                        </SectionCard.Section>
                    </SectionCard.Root>
                    <SectionCard.Root>
                        <SectionCard.Section>
                            <BaseOverlayHeader
                                iconColor="teal"
                                IconComponent={PiArrowsDownUpDuotone}
                                iconVariant="soft"
                                title={t('detailed-user-info-drawer.widget.traffic-information')}
                            />
                        </SectionCard.Section>
                        <SectionCard.Section>
                            <DataList withDivider orientation="vertical">
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.used-traffic')}
                                    value={
                                        prettifyBytesUtil(effectiveTraffic.effectiveUsedBytes) ||
                                        '0 B'
                                    }
                                />
                                <CopyableDataListItem
                                    label={t(
                                        'detailed-user-info-drawer.widget.lifetime-used-traffic'
                                    )}
                                    value={
                                        prettifyBytesUtil(
                                            user.userTraffic.lifetimeUsedTrafficBytes
                                        ) || '0 B'
                                    }
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.traffic-limit')}
                                    value={
                                        effectiveTraffic.effectiveLimitBytes === 0
                                            ? t('detailed-user-info-drawer.widget.unlimited')
                                            : prettifyBytesUtil(
                                                  effectiveTraffic.effectiveLimitBytes
                                              )
                                    }
                                />
                                <CopyableDataListItem
                                    label={t(
                                        'detailed-user-info-drawer.widget.traffic-limit-strategy'
                                    )}
                                    value={user.trafficLimitStrategy}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.last-traffic-reset')}
                                    value={formatTimeUtil({
                                        time: user.lastTrafficResetAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                            </DataList>
                        </SectionCard.Section>
                    </SectionCard.Root>

                    {trafficLimits.length > 0 && (
                        <SectionCard.Root>
                            <SectionCard.Section>
                                <Group align="center" justify="space-between" wrap="nowrap">
                                    <BaseOverlayHeader
                                        iconColor="violet"
                                        IconComponent={TbGauge}
                                        iconVariant="soft"
                                        title={t(
                                            'detailed-user-info-drawer.widget.category-traffic-limits'
                                        )}
                                    />
                                    <Badge color="violet" size="sm" variant="light">
                                        {t('detailed-user-info-drawer.widget.effective-total')}:{' '}
                                        {prettifyBytesUtil(effectiveTraffic.effectiveUsedBytes) ||
                                            '0 B'}{' '}
                                        /{' '}
                                        {effectiveTraffic.effectiveLimitBytes === 0
                                            ? t('detailed-user-info-drawer.widget.unlimited')
                                            : prettifyBytesUtil(
                                                  effectiveTraffic.effectiveLimitBytes
                                              ) || '0 B'}
                                    </Badge>
                                </Group>
                            </SectionCard.Section>
                            <SectionCard.Section>
                                <Stack gap="sm">
                                    {(user.trafficLimitBytes > 0 ||
                                        user.userTraffic.usedTrafficBytes > 0 ||
                                        user.userTraffic.lifetimeUsedTrafficBytes > 0) &&
                                        (() => {
                                            const isBaseUnlimited = user.trafficLimitBytes <= 0
                                            const isBaseLimited =
                                                !isBaseUnlimited &&
                                                user.userTraffic.usedTrafficBytes >=
                                                    user.trafficLimitBytes
                                            const basePct = isBaseUnlimited
                                                ? 0
                                                : Math.min(
                                                      100,
                                                      (user.userTraffic.usedTrafficBytes * 100) /
                                                          user.trafficLimitBytes
                                                  )

                                            return (
                                                <Paper p="sm" radius="md" withBorder>
                                                    <Stack gap="xs">
                                                        <Group
                                                            align="center"
                                                            justify="space-between"
                                                            wrap="nowrap"
                                                        >
                                                            <Group gap="xs" wrap="nowrap">
                                                                <Text fw={600} size="sm">
                                                                    {t(
                                                                        'detailed-user-info-drawer.widget.base-traffic'
                                                                    )}
                                                                </Text>
                                                                <Badge
                                                                    color={
                                                                        isBaseLimited
                                                                            ? 'red'
                                                                            : 'teal'
                                                                    }
                                                                    size="xs"
                                                                    variant="light"
                                                                >
                                                                    {isBaseLimited
                                                                        ? t(
                                                                              'detailed-user-info-drawer.widget.limited'
                                                                          )
                                                                        : t(
                                                                              'detailed-user-info-drawer.widget.active'
                                                                          )}
                                                                </Badge>
                                                            </Group>

                                                            <Tooltip
                                                                label={t(
                                                                    'traffic-limits-card.reset-limit-tooltip'
                                                                )}
                                                            >
                                                                <ActionIcon
                                                                    color="orange"
                                                                    disabled={
                                                                        user.userTraffic
                                                                            .usedTrafficBytes === 0
                                                                    }
                                                                    loading={
                                                                        resettingTarget === 'base'
                                                                    }
                                                                    onClick={() =>
                                                                        handleResetLimit(
                                                                            null,
                                                                            t(
                                                                                'traffic-limits-card.base-limit-name'
                                                                            )
                                                                        )
                                                                    }
                                                                    size="sm"
                                                                    variant="subtle"
                                                                >
                                                                    <PiClockCounterClockwiseDuotone
                                                                        size={16}
                                                                    />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                        </Group>

                                                        <Group justify="space-between">
                                                            <Text ff="monospace" fw={500} size="xs">
                                                                {prettifyBytesUtil(
                                                                    user.userTraffic
                                                                        .usedTrafficBytes
                                                                ) || '0 B'}
                                                            </Text>
                                                            <Text
                                                                c="dimmed"
                                                                ff="monospace"
                                                                size="xs"
                                                            >
                                                                {isBaseUnlimited
                                                                    ? t(
                                                                          'detailed-user-info-drawer.widget.unlimited'
                                                                      )
                                                                    : prettifyBytesUtil(
                                                                          user.trafficLimitBytes
                                                                      ) || '0 B'}
                                                            </Text>
                                                        </Group>

                                                        <Progress
                                                            color={getProgressColor(
                                                                isBaseLimited,
                                                                isBaseUnlimited,
                                                                basePct
                                                            )}
                                                            radius="sm"
                                                            size="sm"
                                                            value={
                                                                isBaseUnlimited
                                                                    ? user.userTraffic
                                                                          .usedTrafficBytes > 0
                                                                        ? 100
                                                                        : 0
                                                                    : basePct
                                                            }
                                                        />

                                                        <Group gap="md" wrap="wrap">
                                                            <Text c="dimmed" size="xs">
                                                                {t(
                                                                    'detailed-user-info-drawer.widget.lifetime-used-traffic'
                                                                )}
                                                                :{' '}
                                                                {prettifyBytesUtil(
                                                                    user.userTraffic
                                                                        .lifetimeUsedTrafficBytes
                                                                ) || '0 B'}
                                                            </Text>
                                                            <Text c="dimmed" size="xs">
                                                                {t(
                                                                    'detailed-user-info-drawer.widget.traffic-limit-strategy'
                                                                )}
                                                                :{' '}
                                                                {strategyLabels.get(
                                                                    user.trafficLimitStrategy
                                                                ) ?? user.trafficLimitStrategy}
                                                            </Text>
                                                            <Text c="dimmed" size="xs">
                                                                {t(
                                                                    'detailed-user-info-drawer.widget.last-traffic-reset'
                                                                )}
                                                                :{' '}
                                                                {user.lastTrafficResetAt
                                                                    ? formatTimeUtil({
                                                                          time: user.lastTrafficResetAt,
                                                                          template:
                                                                              'TIME_FIRST_DATETIME',
                                                                          language: i18n.language
                                                                      })
                                                                    : '–'}
                                                            </Text>
                                                        </Group>
                                                    </Stack>
                                                </Paper>
                                            )
                                        })()}

                                    {trafficLimits.map((limit) => {
                                        const isUnlimited = limit.trafficLimitBytes <= 0
                                        const pct = isUnlimited
                                            ? 0
                                            : Math.min(
                                                  100,
                                                  (limit.usedTrafficBytes * 100) /
                                                      limit.trafficLimitBytes
                                              )

                                        return (
                                            <Paper key={limit.uuid} p="sm" radius="md" withBorder>
                                                <Stack gap="xs">
                                                    <Group
                                                        align="center"
                                                        justify="space-between"
                                                        wrap="nowrap"
                                                    >
                                                        <Group gap="xs" wrap="nowrap">
                                                            <Text fw={600} size="sm">
                                                                {limit.categoryName}
                                                            </Text>
                                                            <Badge
                                                                color={
                                                                    limit.isLimited ? 'red' : 'teal'
                                                                }
                                                                size="xs"
                                                                variant="light"
                                                            >
                                                                {limit.isLimited
                                                                    ? t(
                                                                          'detailed-user-info-drawer.widget.limited'
                                                                      )
                                                                    : t(
                                                                          'detailed-user-info-drawer.widget.active'
                                                                      )}
                                                            </Badge>
                                                        </Group>

                                                        <Tooltip
                                                            label={t(
                                                                'traffic-limits-card.reset-limit-tooltip'
                                                            )}
                                                        >
                                                            <ActionIcon
                                                                color="orange"
                                                                disabled={
                                                                    limit.usedTrafficBytes === 0 &&
                                                                    !limit.isLimited
                                                                }
                                                                loading={
                                                                    resettingTarget ===
                                                                    limit.categoryUuid
                                                                }
                                                                onClick={() =>
                                                                    handleResetLimit(
                                                                        limit.categoryUuid,
                                                                        limit.categoryName
                                                                    )
                                                                }
                                                                size="sm"
                                                                variant="subtle"
                                                            >
                                                                <PiClockCounterClockwiseDuotone
                                                                    size={16}
                                                                />
                                                            </ActionIcon>
                                                        </Tooltip>
                                                    </Group>

                                                    <Group justify="space-between">
                                                        <Text ff="monospace" fw={500} size="xs">
                                                            {prettifyBytesUtil(
                                                                limit.usedTrafficBytes
                                                            ) || '0 B'}
                                                        </Text>
                                                        <Text c="dimmed" ff="monospace" size="xs">
                                                            {isUnlimited
                                                                ? t(
                                                                      'detailed-user-info-drawer.widget.unlimited'
                                                                  )
                                                                : prettifyBytesUtil(
                                                                      limit.trafficLimitBytes
                                                                  ) || '0 B'}
                                                        </Text>
                                                    </Group>

                                                    <Progress
                                                        color={getProgressColor(
                                                            limit.isLimited,
                                                            isUnlimited,
                                                            pct
                                                        )}
                                                        radius="sm"
                                                        size="sm"
                                                        value={
                                                            isUnlimited
                                                                ? limit.usedTrafficBytes > 0
                                                                    ? 100
                                                                    : 0
                                                                : pct
                                                        }
                                                    />

                                                    <Group gap="md" wrap="wrap">
                                                        <Text c="dimmed" size="xs">
                                                            {t(
                                                                'detailed-user-info-drawer.widget.lifetime-used-traffic'
                                                            )}
                                                            :{' '}
                                                            {prettifyBytesUtil(
                                                                limit.lifetimeUsedTrafficBytes
                                                            ) || '0 B'}
                                                        </Text>
                                                        <Text c="dimmed" size="xs">
                                                            {t(
                                                                'detailed-user-info-drawer.widget.traffic-limit-strategy'
                                                            )}
                                                            :{' '}
                                                            {strategyLabels.get(
                                                                limit.trafficLimitStrategy
                                                            ) ?? limit.trafficLimitStrategy}
                                                        </Text>
                                                        <Text c="dimmed" size="xs">
                                                            {t(
                                                                'detailed-user-info-drawer.widget.last-traffic-reset'
                                                            )}
                                                            :{' '}
                                                            {limit.lastTrafficResetAt
                                                                ? formatTimeUtil({
                                                                      time: limit.lastTrafficResetAt,
                                                                      template:
                                                                          'TIME_FIRST_DATETIME',
                                                                      language: i18n.language
                                                                  })
                                                                : '–'}
                                                        </Text>
                                                    </Group>
                                                </Stack>
                                            </Paper>
                                        )
                                    })}
                                </Stack>
                            </SectionCard.Section>
                        </SectionCard.Root>
                    )}
                    <SectionCard.Root>
                        <SectionCard.Section>
                            <BaseOverlayHeader
                                iconColor="orange"
                                IconComponent={PiCalendarDotDuotone}
                                iconSize={16}
                                iconVariant="soft"
                                title={t(
                                    'detailed-user-info-drawer.widget.subscription-information'
                                )}
                            />
                        </SectionCard.Section>
                        <SectionCard.Section>
                            <DataList withDivider orientation="vertical">
                                <CopyableDataListItem
                                    label={t('common.field.subscription-url')}
                                    monospace
                                    value={user.subscriptionUrl}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.expires-at')}
                                    value={formatTimeUtil({
                                        time: user.expireAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.revoked-at')}
                                    value={formatTimeUtil({
                                        time: user.subRevokedAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                            </DataList>
                        </SectionCard.Section>
                    </SectionCard.Root>

                    <SectionCard.Root>
                        <SectionCard.Section>
                            <BaseOverlayHeader
                                iconColor="violet"
                                IconComponent={PiNetworkDuotone}
                                iconVariant="soft"
                                title={t('detailed-user-info-drawer.widget.connection-information')}
                            />
                        </SectionCard.Section>
                        <SectionCard.Section>
                            <DataList withDivider orientation="vertical">
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.trojan-password')}
                                    monospace
                                    value={user.trojanPassword}
                                />
                                <CopyableDataListItem
                                    label="Vless/Hysteria2 UUID"
                                    monospace
                                    value={user.vlessUuid}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.ss-password')}
                                    monospace
                                    value={user.ssPassword}
                                />
                                <CopyableDataListItem
                                    label={t('common.field.first-connected-at')}
                                    value={formatTimeUtil({
                                        time: user.userTraffic.firstConnectedAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                                <CopyableDataListItem
                                    label={t('detailed-user-info-drawer.widget.last-online')}
                                    value={formatTimeUtil({
                                        time: user.userTraffic.onlineAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                                <CopyableDataListItem
                                    label={t(
                                        'detailed-user-info-drawer.widget.last-connected-node'
                                    )}
                                    monospace
                                    value={user.userTraffic.lastConnectedNodeUuid}
                                />
                            </DataList>
                        </SectionCard.Section>
                    </SectionCard.Root>

                    {user.activeInternalSquads && user.activeInternalSquads.length > 0 && (
                        <SectionCard.Root>
                            <SectionCard.Section>
                                <BaseOverlayHeader
                                    iconColor="green"
                                    IconComponent={PiTagDuotone}
                                    iconVariant="soft"
                                    title={t(
                                        'detailed-user-info-drawer.widget.active-internal-squads'
                                    )}
                                />
                            </SectionCard.Section>
                            <SectionCard.Section>
                                <DataList withDivider orientation="vertical">
                                    {user.activeInternalSquads.map((squad) => (
                                        <CopyableDataListItem
                                            key={squad.uuid}
                                            label={squad.name}
                                            monospace
                                            value={squad.uuid}
                                        />
                                    ))}
                                </DataList>
                            </SectionCard.Section>
                        </SectionCard.Root>
                    )}
                    <SectionCard.Root>
                        <SectionCard.Section>
                            <BaseOverlayHeader
                                iconColor="gray"
                                IconComponent={PiClockDuotone}
                                iconVariant="soft"
                                title={t('detailed-user-info-drawer.widget.timestamps')}
                            />
                        </SectionCard.Section>
                        <SectionCard.Section>
                            <DataList withDivider orientation="vertical">
                                <CopyableDataListItem
                                    label={t('common.field.created-at')}
                                    value={formatTimeUtil({
                                        time: user.createdAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                                <CopyableDataListItem
                                    label={t('common.field.updated-at')}
                                    value={formatTimeUtil({
                                        time: user.updatedAt,
                                        template: 'TIME_FIRST_DATETIME',
                                        language: i18n.language
                                    })}
                                />
                            </DataList>
                        </SectionCard.Section>
                    </SectionCard.Root>
                </Stack>
            )}
        </Drawer>
    )
})
