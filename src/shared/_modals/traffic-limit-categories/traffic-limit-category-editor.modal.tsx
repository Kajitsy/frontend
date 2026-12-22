import NiceModal, { useModal } from '@ebay/nice-modal-react'
import {
    Button,
    Checkbox,
    Group,
    Modal,
    Paper,
    Select,
    Stack,
    Switch,
    Textarea,
    TextInput
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import {
    CreateTrafficLimitCategoryCommand,
    GetTrafficLimitCategoriesCommand,
    RESET_PERIODS,
    UpdateTrafficLimitCategoryCommand
} from '@remnawave/backend-contract'
import { useTranslation } from 'react-i18next'
import { PiClockDuotone } from 'react-icons/pi'
import { TbChartLine, TbGauge } from 'react-icons/tb'

import { useNiceMantineModal } from '@shared/_modals/use-nice-modal'
import { useCreateTrafficLimitCategory, useUpdateTrafficLimitCategory } from '@shared/api/hooks'
import { resetDataStrategy } from '@shared/constants/forms'
import { TrafficLimitInput } from '@shared/ui/forms/traffic-limit-input'
import { BaseOverlayHeader } from '@shared/ui/overlays/base-overlay-header'
import { handleFormErrors } from '@shared/utils/misc'

type TTrafficLimitCategory =
    GetTrafficLimitCategoriesCommand.Response['response']['trafficLimitCategories'][number]

type TResetStrategy = CreateTrafficLimitCategoryCommand.RequestBody['defaultTrafficLimitStrategy']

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
    uuid?: string
}

interface IFormProps {
    category?: TTrafficLimitCategory
    hide: () => void
}

const TrafficLimitCategoryEditorForm = ({ category, hide }: IFormProps) => {
    const { t } = useTranslation()

    const isEditMode = Boolean(category)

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
            applyToExistingUsers: false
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

    const handleSubmit = form.onSubmit((values) => {
        const description = values.description.trim() ? values.description.trim() : null
        const defaultTrafficLimitBytes = Math.max(
            0,
            Math.round(values.defaultTrafficLimitBytes ?? 0)
        )
        const applyToExistingUsers = values.isAutoAssignEnabled
            ? values.applyToExistingUsers
            : false

        if (isEditMode && category) {
            updateCategory({
                variables: {
                    uuid: category.uuid,
                    name: values.name.trim(),
                    description,
                    isAutoAssignEnabled: values.isAutoAssignEnabled,
                    defaultTrafficLimitBytes,
                    defaultTrafficLimitStrategy: values.defaultTrafficLimitStrategy,
                    applyToExistingUsers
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
                applyToExistingUsers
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
                                if (!checked) {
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
                                    data={resetDataStrategy(t)}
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

                                <Checkbox
                                    description={t(
                                        'traffic-limit-categories.apply-to-existing-users-description'
                                    )}
                                    label={t('traffic-limit-categories.apply-to-existing-users')}
                                    {...form.getInputProps('applyToExistingUsers', {
                                        type: 'checkbox'
                                    })}
                                />
                            </Stack>
                        )}
                    </Stack>
                </Paper>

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
            size="md"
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
