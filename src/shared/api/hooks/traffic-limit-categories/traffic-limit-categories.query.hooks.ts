import { createQueryKeys } from '@lukemorales/query-key-factory'
import {
    GetTrafficLimitCategoriesCommand,
    GetTrafficLimitCategoryCommand
} from '@remnawave/backend-contract'
import { keepPreviousData } from '@tanstack/react-query'

import { sToMs } from '@shared/utils/time-utils'

import { createGetQueryHook, errorHandler } from '../../tsq-helpers'

export const trafficLimitCategoriesQueryKeys = createQueryKeys('trafficLimitCategories', {
    getTrafficLimitCategories: {
        queryKey: null
    },
    getTrafficLimitCategory: (route: GetTrafficLimitCategoryCommand.RequestParam) => ({
        queryKey: [route]
    })
})

export const useGetTrafficLimitCategories = createGetQueryHook({
    endpoint: GetTrafficLimitCategoriesCommand.TSQ_url,
    responseSchema: GetTrafficLimitCategoriesCommand.ResponseSchema,
    getQueryKey: () => trafficLimitCategoriesQueryKeys.getTrafficLimitCategories.queryKey,
    rQueryParams: {
        placeholderData: keepPreviousData,
        refetchOnMount: true,
        staleTime: sToMs(5)
    },
    errorHandler: (error) => errorHandler(error, 'Get All Traffic Limit Categories')
})

export const useGetTrafficLimitCategory = createGetQueryHook({
    endpoint: GetTrafficLimitCategoryCommand.TSQ_url,
    responseSchema: GetTrafficLimitCategoryCommand.ResponseSchema,
    routeParamsSchema: GetTrafficLimitCategoryCommand.RequestParamSchema,
    getQueryKey: ({ route }) =>
        trafficLimitCategoriesQueryKeys.getTrafficLimitCategory(route!).queryKey,
    rQueryParams: {
        refetchOnMount: true,
        staleTime: sToMs(15)
    },
    errorHandler: (error) => errorHandler(error, 'Get Traffic Limit Category')
})
