import {
    ActionIcon,
    Badge,
    Button,
    Card,
    Group,
    SimpleGrid,
    Stack,
    Text,
    ThemeIcon,
    Title,
    Tooltip
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { GetTrafficLimitCategoriesCommand } from '@remnawave/backend-contract'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PiUsers } from 'react-icons/pi'
import {
    TbBolt,
    TbEdit,
    TbGauge,
    TbPlus,
    TbRefresh,
    TbServer,
    TbTag,
    TbTrash
} from 'react-icons/tb'

import { showModal } from '@shared/_modals/show-modal'
import { useDeleteTrafficLimitCategory } from '@shared/api/hooks'
import { resetDataStrategy } from '@shared/constants/forms'
import { Page } from '@shared/ui/page'
import { PageHeaderShared } from '@shared/ui/page-header/page-header.shared'
import { prettifyBytesUtil } from '@shared/utils/bytes'

type TTrafficLimitCategory =
    GetTrafficLimitCategoriesCommand.Response['response']['trafficLimitCategories'][number]

interface IProps {
    categories: TTrafficLimitCategory[]
    isFetching: boolean
    onRefresh: () => void
}

export const TrafficLimitCategoriesPageComponent = (props: IProps) => {
    const { categories, isFetching, onRefresh } = props
    const { t } = useTranslation()

    const [deletingUuid, setDeletingUuid] = useState<null | string>(null)

    const { mutate: deleteCategory } = useDeleteTrafficLimitCategory()

    const strategyLabels = useMemo(() => {
        const map = new Map<string, string>()
        for (const item of resetDataStrategy(t)) {
            map.set(item.value, item.label)
        }
        return map
    }, [t])

    const handleOpenCreateModal = () => {
        showModal('trafficLimitCategories_editorModal', {})
    }

    const handleOpenEditModal = (category: TTrafficLimitCategory) => {
        showModal('trafficLimitCategories_editorModal', { category })
    }

    const handleDeleteCategory = (category: TTrafficLimitCategory) => {
        modals.openConfirmModal({
            title: t('traffic-limit-categories.delete-confirm-title'),
            children: (
                <Text size="sm">
                    {t('traffic-limit-categories.delete-confirm-description', {
                        name: category.name
                    })}
                </Text>
            ),
            labels: {
                confirm: t('common.action.delete'),
                cancel: t('common.action.cancel')
            },
            confirmProps: { color: 'red', variant: 'soft' },
            cancelProps: { variant: 'subtle' },
            centered: true,
            onConfirm: () => {
                setDeletingUuid(category.uuid)
                deleteCategory(
                    { route: { uuid: category.uuid } },
                    { onSettled: () => setDeletingUuid(null) }
                )
            }
        })
    }

    return (
        <Page title={t('constants.traffic-limit-categories')}>
            <PageHeaderShared
                actions={
                    <Group gap="xs" wrap="nowrap">
                        <Tooltip label={t('common.action.refresh')} withArrow>
                            <ActionIcon
                                loading={isFetching}
                                onClick={onRefresh}
                                size="input-md"
                                variant="soft"
                            >
                                <TbRefresh size={22} />
                            </ActionIcon>
                        </Tooltip>

                        <Button
                            color="teal"
                            leftSection={<TbPlus size={18} />}
                            onClick={handleOpenCreateModal}
                            variant="soft"
                        >
                            {t('traffic-limit-categories.create-category')}
                        </Button>
                    </Group>
                }
                icon={<TbGauge size={24} />}
                title={t('traffic-limit-categories.title')}
            />

            {categories.length === 0 ? (
                <Card p="xl" withBorder>
                    <Stack align="center" gap="md">
                        <TbGauge size={48} style={{ opacity: 0.5 }} />
                        <Stack align="center" gap="xs">
                            <Title c="dimmed" order={4} ta="center">
                                {t('traffic-limit-categories.empty-title')}
                            </Title>
                            <Text c="dimmed" maw={460} size="sm" ta="center">
                                {t('traffic-limit-categories.empty-description')}
                            </Text>
                        </Stack>
                        <Button
                            color="teal"
                            leftSection={<TbPlus size={18} />}
                            onClick={handleOpenCreateModal}
                            variant="soft"
                        >
                            {t('traffic-limit-categories.create-category')}
                        </Button>
                    </Stack>
                </Card>
            ) : (
                <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                    {categories.map((category) => {
                        const defaultLimitLabel =
                            category.defaultTrafficLimitBytes > 0
                                ? (prettifyBytesUtil(category.defaultTrafficLimitBytes) ?? '0')
                                : t('traffic-limit-categories.unlimited')

                        const strategyLabel =
                            strategyLabels.get(category.defaultTrafficLimitStrategy) ??
                            category.defaultTrafficLimitStrategy

                        return (
                            <Card
                                key={category.uuid}
                                padding="md"
                                radius="md"
                                shadow="sm"
                                withBorder
                            >
                                <Stack gap="md" h="100%" justify="space-between">
                                    <Group align="flex-start" justify="space-between" wrap="nowrap">
                                        <Group
                                            align="flex-start"
                                            gap="sm"
                                            style={{ minWidth: 0 }}
                                            wrap="nowrap"
                                        >
                                            <ThemeIcon color="violet" size="lg" variant="soft">
                                                <TbGauge size={20} />
                                            </ThemeIcon>

                                            <Stack gap={2} style={{ minWidth: 0 }}>
                                                <Text fw={600} truncate>
                                                    {category.name}
                                                </Text>
                                                {category.description && (
                                                    <Text c="dimmed" lineClamp={2} size="xs">
                                                        {category.description}
                                                    </Text>
                                                )}
                                            </Stack>
                                        </Group>

                                        <Group gap={4} wrap="nowrap">
                                            <Tooltip label={t('common.action.edit')} withArrow>
                                                <ActionIcon
                                                    onClick={() => handleOpenEditModal(category)}
                                                    variant="subtle"
                                                >
                                                    <TbEdit size={18} />
                                                </ActionIcon>
                                            </Tooltip>

                                            <Tooltip label={t('common.action.delete')} withArrow>
                                                <ActionIcon
                                                    color="red"
                                                    loading={deletingUuid === category.uuid}
                                                    onClick={() => handleDeleteCategory(category)}
                                                    variant="subtle"
                                                >
                                                    <TbTrash size={18} />
                                                </ActionIcon>
                                            </Tooltip>
                                        </Group>
                                    </Group>

                                    <Stack gap="xs">
                                        <Group gap="xs" wrap="wrap">
                                            <Tooltip
                                                label={t('traffic-limit-categories.nodes-tooltip')}
                                                withArrow
                                            >
                                                <Badge
                                                    color={
                                                        category.nodesCount > 0 ? 'blue' : 'gray'
                                                    }
                                                    leftSection={<TbServer size={13} />}
                                                    size="md"
                                                    variant="soft"
                                                >
                                                    {t('traffic-limit-categories.nodes-count', {
                                                        count: category.nodesCount
                                                    })}
                                                </Badge>
                                            </Tooltip>

                                            <Tooltip
                                                label={t('traffic-limit-categories.users-tooltip')}
                                                withArrow
                                            >
                                                <Badge
                                                    color={
                                                        category.usersCount > 0 ? 'teal' : 'gray'
                                                    }
                                                    leftSection={<PiUsers size={13} />}
                                                    size="md"
                                                    variant="soft"
                                                >
                                                    {t('traffic-limit-categories.users-count', {
                                                        count: category.usersCount
                                                    })}
                                                </Badge>
                                            </Tooltip>

                                            {category.isAutoAssignEnabled && (
                                                <Badge
                                                    color="violet"
                                                    leftSection={<TbBolt size={13} />}
                                                    size="md"
                                                    variant="soft"
                                                >
                                                    {t(
                                                        'traffic-limit-categories.auto-assign-badge',
                                                        {
                                                            limit: defaultLimitLabel,
                                                            strategy: strategyLabel
                                                        }
                                                    )}
                                                </Badge>
                                            )}
                                        </Group>

                                        {(category.tagRules ?? []).length > 0 && (
                                            <Stack gap={4}>
                                                <Text c="dimmed" fw={500} size="xs">
                                                    {t(
                                                        'traffic-limit-categories.tariff-rules-section'
                                                    )}
                                                </Text>
                                                <Group gap={6} wrap="wrap">
                                                    {(category.tagRules ?? []).map((rule) => {
                                                        const ruleLimitLabel =
                                                            rule.trafficLimitBytes === 0
                                                                ? t(
                                                                      'traffic-limit-categories.unlimited'
                                                                  )
                                                                : (prettifyBytesUtil(
                                                                      rule.trafficLimitBytes
                                                                  ) ?? '0')
                                                        const ruleStrategyLabel =
                                                            strategyLabels.get(
                                                                rule.trafficLimitStrategy
                                                            ) ?? rule.trafficLimitStrategy

                                                        return (
                                                            <Badge
                                                                color="grape"
                                                                key={rule.uuid}
                                                                leftSection={<TbTag size={12} />}
                                                                size="sm"
                                                                tt="none"
                                                                variant="light"
                                                            >
                                                                {`${rule.tag}: ${ruleLimitLabel} · ${ruleStrategyLabel}`}
                                                            </Badge>
                                                        )
                                                    })}
                                                </Group>
                                            </Stack>
                                        )}
                                    </Stack>
                                </Stack>
                            </Card>
                        )
                    })}
                </SimpleGrid>
            )}
        </Page>
    )
}
