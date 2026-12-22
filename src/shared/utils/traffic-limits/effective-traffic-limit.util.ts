export interface IEffectiveUserTrafficInput {
    trafficLimitBytes: number
    trafficLimits?: {
        isLimited?: boolean
        trafficLimitBytes: number
        usedTrafficBytes: number
    }[]
    userTraffic: {
        usedTrafficBytes: number
    }
}

export interface IEffectiveUserTrafficResult {
    effectiveLimitBytes: number
    effectiveUsedBytes: number
    hasCustomLimits: boolean
    hasLimitedCategory: boolean
    remainingBytes: number
    totalAllBucketsUsedBytes: number
}

export function getEffectiveUserTraffic(
    user: IEffectiveUserTrafficInput
): IEffectiveUserTrafficResult {
    const trafficLimits = user.trafficLimits ?? []
    const totalAllBucketsUsedBytes =
        user.userTraffic.usedTrafficBytes +
        trafficLimits.reduce((acc, limit) => acc + limit.usedTrafficBytes, 0)

    if (trafficLimits.length === 0) {
        const effectiveLimitBytes = user.trafficLimitBytes
        const effectiveUsedBytes = user.userTraffic.usedTrafficBytes
        const remainingBytes =
            effectiveLimitBytes === 0 ? 0 : Math.max(0, effectiveLimitBytes - effectiveUsedBytes)

        return {
            effectiveLimitBytes,
            effectiveUsedBytes,
            remainingBytes,
            hasCustomLimits: false,
            hasLimitedCategory: false,
            totalAllBucketsUsedBytes
        }
    }

    const effectiveLimitBytes =
        (user.trafficLimitBytes > 0 ? user.trafficLimitBytes : 0) +
        trafficLimits.reduce(
            (acc, limit) => acc + (limit.trafficLimitBytes > 0 ? limit.trafficLimitBytes : 0),
            0
        )

    const effectiveUsedBytes =
        effectiveLimitBytes > 0
            ? (user.trafficLimitBytes > 0 ? user.userTraffic.usedTrafficBytes : 0) +
              trafficLimits.reduce(
                  (acc, limit) => acc + (limit.trafficLimitBytes > 0 ? limit.usedTrafficBytes : 0),
                  0
              )
            : totalAllBucketsUsedBytes

    const remainingBytes =
        effectiveLimitBytes === 0 ? 0 : Math.max(0, effectiveLimitBytes - effectiveUsedBytes)

    return {
        effectiveLimitBytes,
        effectiveUsedBytes,
        remainingBytes,
        hasCustomLimits: true,
        hasLimitedCategory: trafficLimits.some((limit) => Boolean(limit.isLimited)),
        totalAllBucketsUsedBytes
    }
}
