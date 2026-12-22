import { useGetTrafficLimitCategories } from '@shared/api/hooks'
import { LoadingScreen } from '@shared/ui'

import { TrafficLimitCategoriesPageComponent } from '../components/traffic-limit-categories.page.component'

export function TrafficLimitCategoriesPageConnector() {
    const { data, isFetching, isLoading, refetch } = useGetTrafficLimitCategories()

    if (isLoading || !data) {
        return <LoadingScreen />
    }

    return (
        <TrafficLimitCategoriesPageComponent
            categories={data.trafficLimitCategories}
            isFetching={isFetching}
            onRefresh={() => refetch()}
        />
    )
}
