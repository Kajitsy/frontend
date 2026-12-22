import {
    ActionIcon,
    Badge,
    Button,
    Group,
    Paper,
    Progress,
    Select,
    Stack,
    Text,
    Tooltip
} from '@mantine/core'
import { UseFormReturnType } from '@mantine/form'
import { modals } from '@mantine/modals'
import {
    CreateUserCommand,
    GetTrafficLimitCategoriesCommand,
    GetUserByIdCommand,
    RESET_PERIODS,
    UpdateUserCommand
} from '@remnawave/backend-contract'
import { ForwardRefComponent, HTMLMotionProps, Variants } from 'motion/react'
import { ReactNode, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PiClockCounterClockwiseDuotone, PiClockDuotone } from 'react-icons/pi'
import { TbChartLine, TbPlus, TbTrash } from 'react-icons/tb'

import { useResetUserTrafficLimit } from '@shared/api/hooks'
import { resetDataStrategy } from '@shared/constants/forms'
import { TrafficLimitInput } from '@shared/ui/forms/traffic-limit-input'
import { BaseOverlayHeader } from '@shared/ui/overlays/base-overlay-header'
import { SectionCard } from '@shared/ui/section-card'
import { prettifyBytesUtil } from '@shared/utils/bytes'
import { getEffectiveUserTraffic } from '@shared/utils/traffic-limits'

type TTrafficLimitCategory =
    GetTrafficLimitCategoriesCommand.Response['response']['trafficLimitCategories'][number]

type TExistingUserTrafficLimit = GetUserByIdCommand.Response['response']['trafficLimits'][number]

type TUserTrafficLimitInput = NonNullable<CreateUserCommand.RequestBody['trafficLimits']>[number]

interface IProps<T extends CreateUserCommand.RequestBody | UpdateUserCommand.RequestBody> {
    baseUsedBytes?: number
    cardVariants: Variants
    existingUserTrafficLimits?: TExistingUserTrafficLimit[]
    form: UseFormReturnType<T>
    motionWrapper: ForwardRefComponent<HTMLDivElement, HTMLMotionProps<'div'>>
    trafficLimitCategories?: TTrafficLimitCategory[]
    userId?: number
}

const getProgressColor = (isLimited: boolean, isUnlimited: boolean, percentage: number) => {
    if (isLimited) return 'red'
    if (isUnlimited) return 'teal'
    if (percentage > 95) return 'red'
    if (percentage > 80) return 'yellow.4'
    return 'teal'
}

export const TrafficLimitsCard = <
    T extends CreateUserCommand.RequestBody | UpdateUserCommand.RequestBody
>(
    props: IProps<T>
) => {
    const { t } = useTranslation()

    const {
        baseUsedBytes,
        cardVariants,
        existingUserTrafficLimits,
        form,
        motionWrapper,
        trafficLimitCategories = [],
        userId
    } = props

    const MotionWrapper = motionWrapper

    const [trafficLimits, setTrafficLimits] = useState<TUserTrafficLimitInput[]>(
        () => form.getValues().trafficLimits ?? []
    )
    const [baseLimitBytes, setBaseLimitBytes] = useState<number>(() => {
        const initial = form.getValues().trafficLimitBytes
        return typeof initial === 'number' && Number.isFinite(initial) ? initial : 0
    })
    const [resettingTarget, setResettingTarget] = useState<null | string>(null)

    const { mutate: resetTrafficLimit } = useResetUserTrafficLimit()

    form.watch('trafficLimits', ({ value }) => {
        setTrafficLimits(value ?? [])
    })

    form.watch('trafficLimitBytes', ({ value }) => {
        setBaseLimitBytes(typeof value === 'number' && Number.isFinite(value) ? value : 0)
    })

    const strategyOptions = useMemo(() => resetDataStrategy(t), [t])

    const existingLimitsByCategory = useMemo(
        () => new Map((existingUserTrafficLimits ?? []).map((item) => [item.categoryUuid, item])),
        [existingUserTrafficLimits]
    )

    const selectedCategoryUuids = useMemo(
        () => new Set(trafficLimits.map((item) => item.categoryUuid)),
        [trafficLimits]
    )

    const unassignedCategories = useMemo(
        () => trafficLimitCategories.filter((cat) => !selectedCategoryUuids.has(cat.uuid)),
        [trafficLimitCategories, selectedCategoryUuids]
    )

    const combinedTraffic = useMemo(
        () =>
            getEffectiveUserTraffic({
                trafficLimitBytes: baseLimitBytes > 0 ? baseLimitBytes : 0,
                userTraffic: {
                    usedTrafficBytes: baseUsedBytes ?? 0
                },
                trafficLimits: trafficLimits.map((row) => {
                    const existing = existingLimitsByCategory.get(row.categoryUuid)
                    return {
                        trafficLimitBytes: row.trafficLimitBytes > 0 ? row.trafficLimitBytes : 0,
                        usedTrafficBytes: existing?.usedTrafficBytes ?? 0,
                        isLimited: existing?.isLimited ?? false
                    }
                })
            }),
        [baseLimitBytes, baseUsedBytes, trafficLimits, existingLimitsByCategory]
    )

    const updateTrafficLimits = (nextLimits: TUserTrafficLimitInput[]) => {
        setTrafficLimits(nextLimits)
        const unionForm: UseFormReturnType<
            CreateUserCommand.RequestBody | UpdateUserCommand.RequestBody
        > = form
        unionForm.setFieldValue('trafficLimits', nextLimits, {
            forceUpdate: false
        })
        form.setTouched((prev) => ({ ...prev, trafficLimits: true }))
    }

    const handleAddLimit = () => {
        const nextCategory = unassignedCategories[0]
        if (!nextCategory) return

        const newRow: TUserTrafficLimitInput = {
            categoryUuid: nextCategory.uuid,
            trafficLimitBytes: nextCategory.isAutoAssignEnabled
                ? nextCategory.defaultTrafficLimitBytes
                : 0,
            trafficLimitStrategy: nextCategory.isAutoAssignEnabled
                ? nextCategory.defaultTrafficLimitStrategy
                : RESET_PERIODS.NO_RESET
        }

        updateTrafficLimits([...trafficLimits, newRow])
    }

    const handleUpdateRow = (categoryUuid: string, patch: Partial<TUserTrafficLimitInput>) => {
        const nextLimits = trafficLimits.map((row) =>
            row.categoryUuid === categoryUuid ? { ...row, ...patch } : row
        )
        updateTrafficLimits(nextLimits)
    }

    const handleRemoveRow = (categoryUuid: string) => {
        const nextLimits = trafficLimits.filter((row) => row.categoryUuid !== categoryUuid)
        updateTrafficLimits(nextLimits)
    }

    const handleConfirmReset = (categoryUuid: null | string, name: string) => {
        if (userId === undefined) return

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
                        route: { userId },
                        variables: { categoryUuid }
                    },
                    {
                        onSettled: () => setResettingTarget(null)
                    }
                )
            }
        })
    }

    const isEditMode = userId !== undefined && baseUsedBytes !== undefined
    const combinedLimitLabel =
        combinedTraffic.effectiveLimitBytes === 0
            ? t('traffic-limits-card.unlimited')
            : prettifyBytesUtil(combinedTraffic.effectiveLimitBytes) || '0 B'

    const inlineTrafficLimitErrorKeys = useMemo(() => {
        const keys = new Set<string>()
        trafficLimits.forEach((_row, index) => {
            keys.add(`trafficLimits.${index}.categoryUuid`)
            keys.add(`trafficLimits.${index}.trafficLimitBytes`)
            keys.add(`trafficLimits.${index}.trafficLimitStrategy`)
        })
        return keys
    }, [trafficLimits])

    const bottomTrafficLimitErrors = useMemo(() => {
        const errors: { key: string; message: ReactNode }[] = []
        if (form.errors.trafficLimits) {
            errors.push({ key: 'trafficLimits', message: form.errors.trafficLimits })
        }
        for (const [key, message] of Object.entries(form.errors)) {
            if (
                key.startsWith('trafficLimits.') &&
                !inlineTrafficLimitErrorKeys.has(key) &&
                message
            ) {
                errors.push({ key, message })
            }
        }
        return errors
    }, [form.errors, inlineTrafficLimitErrorKeys])

    return (
        <MotionWrapper variants={cardVariants}>
            <SectionCard.Root>
                <SectionCard.Section>
                    <BaseOverlayHeader
                        iconColor="violet"
                        IconComponent={TbChartLine}
                        iconSize={20}
                        iconVariant="soft"
                        title={t('traffic-limits-card.traffic-and-limits')}
                        titleOrder={5}
                    />
                </SectionCard.Section>

                <SectionCard.Section>
                    <Stack gap="md">
                        <Group align="flex-start" justify="space-between" wrap="nowrap">
                            <Stack gap={2}>
                                <Text fw={600} size="sm">
                                    {t('traffic-limits-card.base-limit-title')}
                                </Text>
                                <Text c="dimmed" size="xs">
                                    {t('traffic-limits-card.base-limit-description')}
                                </Text>
                            </Stack>

                            {userId !== undefined && (baseUsedBytes ?? 0) > 0 && (
                                <Tooltip label={t('traffic-limits-card.base-limit-reset-label')}>
                                    <ActionIcon
                                        color="orange"
                                        loading={resettingTarget === 'base'}
                                        onClick={() =>
                                            handleConfirmReset(
                                                null,
                                                t('traffic-limits-card.base-limit-name')
                                            )
                                        }
                                        size="sm"
                                        variant="subtle"
                                    >
                                        <PiClockCounterClockwiseDuotone size={16} />
                                    </ActionIcon>
                                </Tooltip>
                            )}
                        </Group>

                        <TrafficLimitInput
                            description={t('traffic-limits-card.traffic-limit-description')}
                            key={form.key('trafficLimitBytes')}
                            label={t('traffic-limits-card.traffic-limit')}
                            leftSection={<TbChartLine size={16} />}
                            {...form.getInputProps('trafficLimitBytes')}
                            styles={{
                                label: { fontWeight: 500 }
                            }}
                        />

                        <Select
                            allowDeselect={false}
                            comboboxProps={{
                                transitionProps: { transition: 'fade', duration: 200 }
                            }}
                            data={strategyOptions}
                            defaultValue={form.values.trafficLimitStrategy}
                            description={t(
                                'create-user-modal.widget.traffic-reset-strategy-description'
                            )}
                            key={form.key('trafficLimitStrategy')}
                            label={t('create-user-modal.widget.traffic-reset-strategy')}
                            leftSection={<PiClockDuotone size="16px" />}
                            placeholder={t('create-user-modal.widget.pick-value')}
                            {...form.getInputProps('trafficLimitStrategy')}
                            styles={{
                                label: { fontWeight: 500 }
                            }}
                        />
                    </Stack>
                </SectionCard.Section>

                <SectionCard.Section>
                    <Stack gap="sm">
                        <Group align="flex-start" justify="space-between" wrap="nowrap">
                            <Stack gap={2}>
                                <Text fw={600} size="sm">
                                    {t('traffic-limits-card.category-limits-title')}
                                </Text>
                                <Text c="dimmed" size="xs">
                                    {t('traffic-limits-card.category-limits-description')}
                                </Text>
                            </Stack>

                            <Button
                                disabled={
                                    trafficLimitCategories.length === 0 ||
                                    unassignedCategories.length === 0
                                }
                                leftSection={<TbPlus size={14} />}
                                onClick={handleAddLimit}
                                size="xs"
                                style={{ flexShrink: 0 }}
                                variant="light"
                            >
                                {t('traffic-limits-card.add-limit')}
                            </Button>
                        </Group>

                        {trafficLimitCategories.length === 0 && trafficLimits.length === 0 && (
                            <Text c="dimmed" size="xs">
                                {t('traffic-limits-card.no-categories-hint')}
                            </Text>
                        )}

                        {trafficLimits.length > 0 && (
                            <Stack gap="xs">
                                {trafficLimits.map((row, index) => {
                                    const existing = existingLimitsByCategory.get(row.categoryUuid)

                                    const availableOptions = trafficLimitCategories
                                        .filter(
                                            (cat) =>
                                                cat.uuid === row.categoryUuid ||
                                                !selectedCategoryUuids.has(cat.uuid)
                                        )
                                        .map((cat) => ({
                                            value: cat.uuid,
                                            label: cat.name
                                        }))

                                    if (
                                        !availableOptions.some(
                                            (option) => option.value === row.categoryUuid
                                        )
                                    ) {
                                        availableOptions.unshift({
                                            value: row.categoryUuid,
                                            label: existing?.categoryName ?? row.categoryUuid
                                        })
                                    }

                                    const rowLimitBytes =
                                        row.trafficLimitBytes > 0 ? row.trafficLimitBytes : 0
                                    const rowIsUnlimited = rowLimitBytes === 0
                                    const rowUsedBytes = existing?.usedTrafficBytes ?? 0
                                    const rowPercentage = rowIsUnlimited
                                        ? 0
                                        : Math.min(100, (rowUsedBytes * 100) / rowLimitBytes)
                                    const rowCategoryName =
                                        existing?.categoryName ??
                                        availableOptions.find(
                                            (option) => option.value === row.categoryUuid
                                        )?.label ??
                                        row.categoryUuid

                                    return (
                                        <Paper key={row.categoryUuid} p="xs" radius="md" withBorder>
                                            <Stack gap="xs">
                                                <Group
                                                    align="center"
                                                    gap="xs"
                                                    justify="space-between"
                                                    wrap="nowrap"
                                                >
                                                    <Select
                                                        allowDeselect={false}
                                                        comboboxProps={{
                                                            transitionProps: {
                                                                transition: 'fade',
                                                                duration: 200
                                                            }
                                                        }}
                                                        data={availableOptions}
                                                        error={
                                                            form.errors[
                                                                `trafficLimits.${index}.categoryUuid`
                                                            ]
                                                        }
                                                        flex={1}
                                                        onChange={(nextUuid) => {
                                                            if (
                                                                nextUuid &&
                                                                nextUuid !== row.categoryUuid
                                                            ) {
                                                                handleUpdateRow(row.categoryUuid, {
                                                                    categoryUuid: nextUuid
                                                                })
                                                            }
                                                        }}
                                                        placeholder={t(
                                                            'traffic-limits-card.select-category-placeholder'
                                                        )}
                                                        size="xs"
                                                        value={row.categoryUuid}
                                                    />

                                                    <Group gap={4} wrap="nowrap">
                                                        {existing && userId !== undefined && (
                                                            <Tooltip
                                                                label={t(
                                                                    'traffic-limits-card.reset-limit-tooltip'
                                                                )}
                                                            >
                                                                <ActionIcon
                                                                    color="orange"
                                                                    disabled={
                                                                        existing.usedTrafficBytes ===
                                                                            0 && !existing.isLimited
                                                                    }
                                                                    loading={
                                                                        resettingTarget ===
                                                                        row.categoryUuid
                                                                    }
                                                                    onClick={() =>
                                                                        handleConfirmReset(
                                                                            row.categoryUuid,
                                                                            rowCategoryName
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
                                                        )}

                                                        <Tooltip
                                                            label={t(
                                                                'traffic-limits-card.remove-limit-tooltip'
                                                            )}
                                                        >
                                                            <ActionIcon
                                                                color="red"
                                                                onClick={() =>
                                                                    handleRemoveRow(
                                                                        row.categoryUuid
                                                                    )
                                                                }
                                                                size="sm"
                                                                variant="subtle"
                                                            >
                                                                <TbTrash size={16} />
                                                            </ActionIcon>
                                                        </Tooltip>
                                                    </Group>
                                                </Group>

                                                <TrafficLimitInput
                                                    description={t(
                                                        'traffic-limits-card.traffic-limit-description'
                                                    )}
                                                    error={
                                                        form.errors[
                                                            `trafficLimits.${index}.trafficLimitBytes`
                                                        ]
                                                    }
                                                    label={t('traffic-limits-card.traffic-limit')}
                                                    leftSection={<TbChartLine size={14} />}
                                                    onChange={(bytes) =>
                                                        handleUpdateRow(row.categoryUuid, {
                                                            trafficLimitBytes: Math.max(
                                                                0,
                                                                Math.round(bytes ?? 0)
                                                            )
                                                        })
                                                    }
                                                    size="xs"
                                                    styles={{
                                                        label: { fontWeight: 500 }
                                                    }}
                                                    value={row.trafficLimitBytes}
                                                />

                                                <Select
                                                    allowDeselect={false}
                                                    comboboxProps={{
                                                        transitionProps: {
                                                            transition: 'fade',
                                                            duration: 200
                                                        }
                                                    }}
                                                    data={strategyOptions}
                                                    error={
                                                        form.errors[
                                                            `trafficLimits.${index}.trafficLimitStrategy`
                                                        ]
                                                    }
                                                    label={t(
                                                        'create-user-modal.widget.traffic-reset-strategy'
                                                    )}
                                                    leftSection={<PiClockDuotone size={14} />}
                                                    onChange={(val) => {
                                                        if (val) {
                                                            handleUpdateRow(row.categoryUuid, {
                                                                trafficLimitStrategy:
                                                                    val as TUserTrafficLimitInput['trafficLimitStrategy']
                                                            })
                                                        }
                                                    }}
                                                    size="xs"
                                                    styles={{
                                                        label: { fontWeight: 500 }
                                                    }}
                                                    value={row.trafficLimitStrategy}
                                                />

                                                {existing && (
                                                    <Stack gap={4}>
                                                        <Group
                                                            align="center"
                                                            gap="xs"
                                                            justify="space-between"
                                                        >
                                                            <Text
                                                                c="dimmed"
                                                                ff="monospace"
                                                                size="xs"
                                                            >
                                                                {prettifyBytesUtil(rowUsedBytes) ||
                                                                    '0 B'}{' '}
                                                                /{' '}
                                                                {rowIsUnlimited
                                                                    ? t(
                                                                          'traffic-limits-card.unlimited'
                                                                      )
                                                                    : prettifyBytesUtil(
                                                                          rowLimitBytes
                                                                      ) || '0 B'}
                                                            </Text>

                                                            {existing.isLimited && (
                                                                <Badge
                                                                    color="red"
                                                                    size="xs"
                                                                    variant="light"
                                                                >
                                                                    {t(
                                                                        'traffic-limits-card.limited'
                                                                    )}
                                                                </Badge>
                                                            )}
                                                        </Group>

                                                        <Progress
                                                            color={getProgressColor(
                                                                existing.isLimited,
                                                                rowIsUnlimited,
                                                                rowPercentage
                                                            )}
                                                            radius="sm"
                                                            size="xs"
                                                            value={
                                                                rowIsUnlimited
                                                                    ? rowUsedBytes > 0
                                                                        ? 100
                                                                        : 0
                                                                    : rowPercentage
                                                            }
                                                        />
                                                    </Stack>
                                                )}
                                            </Stack>
                                        </Paper>
                                    )
                                })}
                            </Stack>
                        )}

                        {bottomTrafficLimitErrors.length > 0 && (
                            <Stack gap={4}>
                                {bottomTrafficLimitErrors.map((err) => (
                                    <Text c="red" key={err.key} size="xs">
                                        {err.message}
                                    </Text>
                                ))}
                            </Stack>
                        )}

                        <Paper p="xs" radius="md" withBorder>
                            <Group align="center" justify="space-between" wrap="nowrap">
                                <Text c="dimmed" fw={500} size="xs">
                                    {t('traffic-limits-card.combined-total')}
                                </Text>
                                <Text ff="monospace" fw={600} size="xs">
                                    {isEditMode
                                        ? `${prettifyBytesUtil(combinedTraffic.effectiveUsedBytes) || '0 B'} / ${combinedLimitLabel}`
                                        : combinedLimitLabel}
                                </Text>
                            </Group>
                        </Paper>
                    </Stack>
                </SectionCard.Section>
            </SectionCard.Root>
        </MotionWrapper>
    )
}
