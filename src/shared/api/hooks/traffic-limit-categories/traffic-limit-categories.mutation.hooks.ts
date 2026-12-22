import { notifications } from '@mantine/notifications'
import {
    CreateTrafficLimitCategoryCommand,
    DeleteTrafficLimitCategoryCommand,
    UpdateTrafficLimitCategoryCommand
} from '@remnawave/backend-contract'
import { t } from 'i18next'

import { createMutationHook } from '../../tsq-helpers'
import { nodesQueryKeys } from '../nodes/nodes.query.hooks'
import { usersQueryKeys } from '../users/users.query.hooks'
import { trafficLimitCategoriesQueryKeys } from './traffic-limit-categories.query.hooks'

export const useCreateTrafficLimitCategory = createMutationHook({
    endpoint: CreateTrafficLimitCategoryCommand.TSQ_url,
    bodySchema: CreateTrafficLimitCategoryCommand.RequestBodySchema,
    responseSchema: CreateTrafficLimitCategoryCommand.ResponseSchema,
    requestMethod: CreateTrafficLimitCategoryCommand.endpointDetails.REQUEST_METHOD,
    rMutationParams: {
        onSuccess: (_data, { variables }, _context, queryClient) => {
            queryClient.invalidateQueries({
                queryKey: trafficLimitCategoriesQueryKeys._def
            })

            if (variables?.applyToExistingUsers) {
                queryClient.invalidateQueries({
                    queryKey: usersQueryKeys._def
                })
            }

            notifications.show({
                title: t('common.message.success'),
                message: t('traffic-limit-categories.notifications.create-success'),
                color: 'teal'
            })
        },
        onError: (error) => {
            notifications.show({
                title: t('traffic-limit-categories.notifications.create-error'),
                message:
                    error instanceof Error ? error.message : 'Request failed with unknown error.',
                color: 'red'
            })
        }
    }
})

export const useUpdateTrafficLimitCategory = createMutationHook({
    endpoint: UpdateTrafficLimitCategoryCommand.TSQ_url,
    bodySchema: UpdateTrafficLimitCategoryCommand.RequestBodySchema,
    responseSchema: UpdateTrafficLimitCategoryCommand.ResponseSchema,
    requestMethod: UpdateTrafficLimitCategoryCommand.endpointDetails.REQUEST_METHOD,
    rMutationParams: {
        onSuccess: (_data, _variables, _context, queryClient) => {
            queryClient.invalidateQueries({
                queryKey: trafficLimitCategoriesQueryKeys._def
            })
            queryClient.invalidateQueries({
                queryKey: nodesQueryKeys._def
            })
            queryClient.invalidateQueries({
                queryKey: usersQueryKeys._def
            })

            notifications.show({
                title: t('common.message.success'),
                message: t('traffic-limit-categories.notifications.update-success'),
                color: 'teal'
            })
        },
        onError: (error) => {
            notifications.show({
                title: t('traffic-limit-categories.notifications.update-error'),
                message:
                    error instanceof Error ? error.message : 'Request failed with unknown error.',
                color: 'red'
            })
        }
    }
})

export const useDeleteTrafficLimitCategory = createMutationHook({
    endpoint: DeleteTrafficLimitCategoryCommand.TSQ_url,
    routeParamsSchema: DeleteTrafficLimitCategoryCommand.RequestParamSchema,
    requestMethod: DeleteTrafficLimitCategoryCommand.endpointDetails.REQUEST_METHOD,
    rMutationParams: {
        onSuccess: (_data, _variables, _context, queryClient) => {
            queryClient.invalidateQueries({
                queryKey: trafficLimitCategoriesQueryKeys._def
            })
            queryClient.invalidateQueries({
                queryKey: nodesQueryKeys._def
            })
            queryClient.invalidateQueries({
                queryKey: usersQueryKeys._def
            })

            notifications.show({
                title: t('common.message.success'),
                message: t('traffic-limit-categories.notifications.delete-success'),
                color: 'teal'
            })
        },
        onError: (error) => {
            notifications.show({
                title: t('traffic-limit-categories.notifications.delete-error'),
                message:
                    error instanceof Error ? error.message : 'Request failed with unknown error.',
                color: 'red'
            })
        }
    }
})
