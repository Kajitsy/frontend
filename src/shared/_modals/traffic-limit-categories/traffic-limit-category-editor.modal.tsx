import NiceModal, { useModal } from '@ebay/nice-modal-react'
import {
    ActionIcon,
    Autocomplete,
    Button,
    Checkbox,
    Group,
    Modal,
    Paper,
    Select,
    SimpleGrid,
    Stack,
    Switch,
    Text,
    Textarea,
    TextInput,
    Tooltip
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import {
    CreateTrafficLimitCategoryCommand,
    GetTrafficLimitCategoriesCommand,
    RESET_PERIODS,
    UpdateTrafficLimitCategoryCommand
} from '@remnawave/backend-contract'
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PiClockDuotone } from 'react-icons/pi'
import { TbChartLine, TbGauge, TbPlus, TbTag, TbTrash } from 'react-icons/tb'

import { useNiceMantineModal } from '@shared/_modals/use-nice-modal'
import {
    useCreateTrafficLimitCategory,
    useGetUserTags,
    useUpdateTrafficLimitCategory
} from '@shared/api/hooks'
import { resetDataStrategy } from '@shared/constants/forms'
import { TrafficLimitInput } from '@shared/ui/forms/traffic-limit-input'
import { BaseOverlayHeader } from '@shared/ui/overlays/base-overlay-header'
import { handleFormErrors } from '@shared/utils/misc'

type TTrafficLimitCategory =
    GetTrafficLimitCategoriesCommand.Response['response']['trafficLimitCategories'][number]

type TResetStrategy = CreateTrafficLimitCategoryCommand.RequestBody['defaultTrafficLimitStrategy']

interface ITagRuleFormValue {
    tag: string
    trafficLimitBytes: number
    trafficLimitStrategy: TResetStrategy
}

interface IProps {
    category?: TTrafficLimitCategory
}

interface IFormValues {
    applyToExistingUsers: boolean
    defaultTrafficLimitBytes: number
    defaultTrafficLimitStrategy: TResetStrategy
    description: string
    isAutoAssignEnabled: boolean
    name: string
    tagRules: ITagRuleFormValue[]
    uuid?: string
}

interface IFormProps {
    category?: TTrafficLimitCategory
    hide: () => void
}

const TrafficLimitCategoryEditorForm = ({ category, hide }: IFormProps) => {
    const { t } = useTranslation()

    const isEditMode = Boolean(category)
    const { data: userTagsData } = useGetUserTags()

    const initialTagRules = category?.tagRules ?? []
    const nextRuleKeyRef = useRef(initialTagRules.length)
    const [ruleKeys, setRuleKeys] = useState<string[]>(() =>
        initialTagRules.map((rule) => rule.uuid)
    )

    const strategyOptions = useMemo(() => resetDataStrategy(t), [t])
    const allUserTags = useMemo(() => Array.from(new Set(userTagsData?.tags ?? [])), [userTagsData])

    const form = useForm<IFormValues>({
        name: 'traffic-limit-category-editor-form',
        mode: 'controlled',
        initialValues: {
            ...(category ? { uuid: category.uuid } : {}),
            name: category?.name ?? '',
            description: category?.description ?? '',
            isAutoAssignEnabled: category?.isAutoAssignEnabled ?? false,
            defaultTrafficLimitBytes: category?.defaultTrafficLimitBytes ?? 0,
            defaultTrafficLimitStrategy:
                category?.defaultTrafficLimitStrategy ?? RESET_PERIODS.NO_RESET,
            applyToExistingUsers: false,
            tagRules: initialTagRules.map((rule) => ({
                tag: rule.tag,
                trafficLimitBytes: rule.trafficLimitBytes,
                trafficLimitStrategy: rule.trafficLimitStrategy
            }))
        },
        validate: schemaResolver(
            isEditMode
                ? UpdateTrafficLimitCategoryCommand.RequestBodySchema
                : CreateTrafficLimitCategoryCommand.RequestBodySchema
        )
    })

    const { mutate: createCategory, isPending: isCreatePending } = useCreateTrafficLimitCategory({
        mutationFns: {
            onSuccess: () => {
                hide()
            },
            onError: (error) => handleFormErrors(form, error)
        }
    })

    const { mutate: updateCategory, isPending: isUpdatePending } = useUpdateTrafficLimitCategory({
        mutationFns: {
            onSuccess: () => {
                hide()
            },
            onError: (error) => handleFormErrors(form, error)
        }
    })

    const isPending = isCreatePending || isUpdatePending
    const canApplyToExistingUsers =
        form.values.isAutoAssignEnabled || form.values.tagRules.length > 0

    const handleAddTagRule = () => {
        setRuleKeys((prev) => [...prev, `new-${nextRuleKeyRef.current++}`])
        form.clearFieldError('tagRules')
        form.insertListItem('tagRules', {
            tag: '',
            trafficLimitBytes: 0,
            trafficLimitStrategy: RESET_PERIODS.NO_RESET
        })
    }

    const handleRemoveTagRule = (index: number) => {
        setRuleKeys((prev) => prev.filter((_, i) => i !== index))
        form.clearFieldError('tagRules')
        form.removeListItem('tagRules', index)
        if (!form.values.isAutoAssignEnabled && form.values.tagRules.length <= 1) {
            form.setFieldValue('applyToExistingUsers', false)
        }
    }

    const handleSubmit = form.onSubmit((values) => {
        const description = values.description.trim() ? values.description.trim() : null
        const defaultTrafficLimitBytes = Math.max(
            0,
            Math.round(values.defaultTrafficLimitBytes ?? 0)
        )
        const tagRules = values.tagRules.map((rule) => ({
            tag: rule.tag.trim().toUpperCase(),
            trafficLimitBytes: Math.max(0, Math.round(rule.trafficLimitBytes ?? 0)),
            trafficLimitStrategy: rule.trafficLimitStrategy
        }))
        const applyToExistingUsers =
            values.isAutoAssignEnabled || tagRules.length > 0 ? values.applyToExistingUsers : false

        if (isEditMode && category) {
            updateCategory({
                variables: {
                    uuid: category.uuid,
                    name: values.name.trim(),
                    description,
                    isAutoAssignEnabled: values.isAutoAssignEnabled,
                    defaultTrafficLimitBytes,
                    defaultTrafficLimitStrategy: values.defaultTrafficLimitStrategy,
                    applyToExistingUsers,
                    tagRules
                }
            })

            return
        }

        createCategory({
            variables: {
                name: values.name.trim(),
                description,
                isAutoAssignEnabled: values.isAutoAssignEnabled,
                defaultTrafficLimitBytes,
                defaultTrafficLimitStrategy: values.defaultTrafficLimitStrategy,
                applyToExistingUsers,
                tagRules
            }
        })
    })

    return (
        <form onSubmit={handleSubmit}>
            <Stack gap="md">
                <TextInput
                    label={t('common.field.name')}
                    maxLength={50}
                    placeholder={t('traffic-limit-categories.name-placeholder')}
                    required
                    {...form.getInputProps('name')}
                />

                <Textarea
                    autosize
                    label={t('common.field.description')}
                    maxLength={255}
                    maxRows={4}
                    minRows={2}
                    placeholder={t('traffic-limit-categories.description-placeholder')}
                    {...form.getInputProps('description')}
                />

                <Paper p="sm" radius="md" withBorder>
                    <Stack gap="md">
                        <Switch
                            checked={form.values.isAutoAssignEnabled}
                            description={t('traffic-limit-categories.auto-assign-description')}
                            label={t('traffic-limit-categories.auto-assign-label')}
                            onChange={(event) => {
                                const checked = event.currentTarget.checked
                                form.setFieldValue('isAutoAssignEnabled', checked)
                                if (!checked && form.values.tagRules.length === 0) {
                                    form.setFieldValue('applyToExistingUsers', false)
                                }
                            }}
                        />

                        {form.values.isAutoAssignEnabled && (
                            <Stack gap="md">
                                <TrafficLimitInput
                                    description={t(
                                        'traffic-limit-categories.default-limit-description'
                                    )}
                                    error={form.errors.defaultTrafficLimitBytes}
                                    label={t('traffic-limit-categories.default-limit')}
                                    leftSection={<TbChartLine size={16} />}
                                    onChange={(bytes) =>
                                        form.setFieldValue(
                                            'defaultTrafficLimitBytes',
                                            Math.max(0, Math.round(bytes ?? 0))
                                        )
                                    }
                                    value={form.values.defaultTrafficLimitBytes}
                                />

                                <Select
                                    allowDeselect={false}
                                    comboboxProps={{
                                        transitionProps: { transition: 'fade', duration: 200 }
                                    }}
                                    data={strategyOptions}
                                    description={t(
                                        'traffic-limit-categories.default-reset-strategy-description'
                                    )}
                                    error={form.errors.defaultTrafficLimitStrategy}
                                    label={t('traffic-limit-categories.default-reset-strategy')}
                                    leftSection={<PiClockDuotone size={16} />}
                                    onChange={(val) => {
                                        if (val) {
                                            form.setFieldValue(
                                                'defaultTrafficLimitStrategy',
                                                val as TResetStrategy
                                            )
                                        }
                                    }}
                                    value={form.values.defaultTrafficLimitStrategy}
                                />
                            </Stack>
                        )}
                    </Stack>
                </Paper>

                <Paper p="sm" radius="md" withBorder>
                    <Stack gap="sm">
                        <Group align="flex-start" justify="space-between" wrap="nowrap">
                            <Stack gap={2}>
                                <Text fw={500} size="sm">
                                    {t('traffic-limit-categories.tariff-rules-title')}
                                </Text>
                                <Text c="dimmed" size="xs">
                                    {t('traffic-limit-categories.tariff-rules-description')}
                                </Text>
                            </Stack>

                            <Button
                                leftSection={<TbPlus size={14} />}
                                onClick={handleAddTagRule}
                                size="xs"
                                style={{ flexShrink: 0 }}
                                variant="light"
                            >
                                {t('traffic-limit-categories.add-tariff-rule')}
                            </Button>
                        </Group>

                        {form.values.tagRules.length === 0 ? (
                            <Text c="dimmed" size="xs">
                                {t('traffic-limit-categories.tariff-rules-empty')}
                            </Text>
                        ) : (
                            <Stack gap="xs">
                                {form.values.tagRules.map((rule, index) => {
                                    const usedTags = new Set(
                                        form.values.tagRules
                                            .filter((_, i) => i !== index)
                                            .map((item) => item.tag.trim().toUpperCase())
                                            .filter(Boolean)
                                    )
                                    const availableTags = allUserTags.filter(
                                        (tag) => !usedTags.has(tag.toUpperCase())
                                    )

                                    return (
                                        <Paper
                                            key={ruleKeys[index] ?? index}
                                            p="xs"
                                            radius="sm"
                                            withBorder
                                        >
                                            <Stack gap="xs">
                                                <Group align="flex-start" gap="xs" wrap="nowrap">
                                                    <Autocomplete
                                                        comboboxProps={{
                                                            transitionProps: {
                                                                transition: 'fade',
                                                                duration: 200
                                                            }
                                                        }}
                                                        data={availableTags}
                                                        error={form.errors[`tagRules.${index}.tag`]}
                                                        flex={1}
                                                        label={t(
                                                            'traffic-limit-categories.tariff-tag-label'
                                                        )}
                                                        leftSection={<TbTag size={14} />}
                                                        maxLength={16}
                                                        onChange={(val) => {
                                                            form.clearFieldError('tagRules')
                                                            form.setFieldValue(
                                                                `tagRules.${index}.tag`,
                                                                val
                                                                    .toUpperCase()
                                                                    .replace(/[^A-Z0-9_]/g, '')
                                                            )
                                                        }}
                                                        placeholder={t(
                                                            'traffic-limit-categories.tariff-tag-placeholder'
                                                        )}
                                                        required
                                                        size="xs"
                                                        value={rule.tag}
                                                    />

                                                    <Tooltip
                                                        label={t(
                                                            'traffic-limit-categories.tariff-rule-remove'
                                                        )}
                                                        withArrow
                                                    >
                                                        <ActionIcon
                                                            aria-label={t(
                                                                'traffic-limit-categories.tariff-rule-remove'
                                                            )}
                                                            color="red"
                                                            mt={22}
                                                            onClick={() =>
                                                                handleRemoveTagRule(index)
                                                            }
                                                            size="input-xs"
                                                            variant="subtle"
                                                        >
                                                            <TbTrash size={16} />
                                                        </ActionIcon>
                                                    </Tooltip>
                                                </Group>

                                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                                                    <TrafficLimitInput
                                                        error={
                                                            form.errors[
                                                                `tagRules.${index}.trafficLimitBytes`
                                                            ]
                                                        }
                                                        label={t(
                                                            'traffic-limits-card.traffic-limit'
                                                        )}
                                                        leftSection={<TbChartLine size={14} />}
                                                        onChange={(bytes) =>
                                                            form.setFieldValue(
                                                                `tagRules.${index}.trafficLimitBytes`,
                                                                Math.max(0, Math.round(bytes ?? 0))
                                                            )
                                                        }
                                                        size="xs"
                                                        value={rule.trafficLimitBytes}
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
                                                                `tagRules.${index}.trafficLimitStrategy`
                                                            ]
                                                        }
                                                        label={t(
                                                            'create-user-modal.widget.traffic-reset-strategy'
                                                        )}
                                                        leftSection={<PiClockDuotone size={14} />}
                                                        onChange={(val) => {
                                                            if (val) {
                                                                form.setFieldValue(
                                                                    `tagRules.${index}.trafficLimitStrategy`,
                                                                    val as TResetStrategy
                                                                )
                                                            }
                                                        }}
                                                        size="xs"
                                                        value={rule.trafficLimitStrategy}
                                                    />
                                                </SimpleGrid>
                                            </Stack>
                                        </Paper>
                                    )
                                })}
                            </Stack>
                        )}

                        {form.errors.tagRules && (
                            <Text c="red" size="xs">
                                {form.errors.tagRules}
                            </Text>
                        )}
                    </Stack>
                </Paper>

                {canApplyToExistingUsers && (
                    <Paper p="sm" radius="md" withBorder>
                        <Checkbox
                            description={t(
                                'traffic-limit-categories.apply-to-existing-users-description'
                            )}
                            label={t('traffic-limit-categories.apply-to-existing-users')}
                            {...form.getInputProps('applyToExistingUsers', {
                                type: 'checkbox'
                            })}
                        />
                    </Paper>
                )}

                <Group justify="flex-end" mt="xs">
                    <Button onClick={hide} variant="subtle">
                        {t('common.action.cancel')}
                    </Button>
                    <Button color="teal" loading={isPending} type="submit" variant="soft">
                        {isEditMode ? t('common.action.save') : t('common.action.create')}
                    </Button>
                </Group>
            </Stack>
        </form>
    )
}

export const TrafficLimitCategoryEditorModal = NiceModal.create((props: IProps) => {
    const { category } = props

    const modal = useModal()
    const { modalProps, hide } = useNiceMantineModal({ modal })
    const { t } = useTranslation()

    const isEditMode = Boolean(category)

    return (
        <Modal
            {...modalProps}
            centered
            size="lg"
            title={
                <BaseOverlayHeader
                    iconColor="violet"
                    IconComponent={TbGauge}
                    iconVariant="soft"
                    title={
                        isEditMode
                            ? t('traffic-limit-categories.edit-category')
                            : t('traffic-limit-categories.create-category')
                    }
                />
            }
            transitionProps={{ transition: 'fade', duration: 200 }}
        >
            <TrafficLimitCategoryEditorForm
                category={category}
                hide={hide}
                key={category?.uuid ?? 'create'}
            />
        </Modal>
    )
})
