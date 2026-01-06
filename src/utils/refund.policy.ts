/**
 * Refund Policy Utility
 * Calculates refund amount based on cancellation time relative to event date
 */

export interface RefundPolicyResult {
    isEligible: boolean;
    refundPercentage: number;
    refundAmount: number;
    reason: string;
}

/**
 * Calculate refund amount based on cancellation policy
 * 
 * Policy:
 * - More than 7 days before event: 100% refund
 * - 3-7 days before event: 75% refund
 * - 1-3 days before event: 50% refund
 * - Less than 24 hours before event: 25% refund
 * - After event start: No refund
 */
export const calculateRefund = (
    eventDate: Date,
    totalAmount: number,
    cancellationDate: Date = new Date()
): RefundPolicyResult => {
    // Calculate time difference in milliseconds
    const timeDiff = eventDate.getTime() - cancellationDate.getTime();

    // Convert to days
    const daysUntilEvent = timeDiff / (1000 * 60 * 60 * 24);

    // Event has already started or passed
    if (daysUntilEvent < 0) {
        return {
            isEligible: false,
            refundPercentage: 0,
            refundAmount: 0,
            reason: 'Event has already started or passed. No refund available.',
        };
    }

    // More than 7 days before event
    if (daysUntilEvent > 7) {
        return {
            isEligible: true,
            refundPercentage: 100,
            refundAmount: totalAmount,
            reason: 'Cancelled more than 7 days before event. Full refund.',
        };
    }

    // 3-7 days before event
    if (daysUntilEvent >= 3 && daysUntilEvent <= 7) {
        const refundAmount = totalAmount * 0.75;
        return {
            isEligible: true,
            refundPercentage: 75,
            refundAmount,
            reason: 'Cancelled 3-7 days before event. 75% refund.',
        };
    }

    // 1-3 days before event
    if (daysUntilEvent >= 1 && daysUntilEvent < 3) {
        const refundAmount = totalAmount * 0.50;
        return {
            isEligible: true,
            refundPercentage: 50,
            refundAmount,
            reason: 'Cancelled 1-3 days before event. 50% refund.',
        };
    }

    // Less than 24 hours before event
    if (daysUntilEvent < 1) {
        const refundAmount = totalAmount * 0.25;
        return {
            isEligible: true,
            refundPercentage: 25,
            refundAmount,
            reason: 'Cancelled less than 24 hours before event. 25% refund.',
        };
    }

    // Default case (should not reach here)
    return {
        isEligible: false,
        refundPercentage: 0,
        refundAmount: 0,
        reason: 'Unable to calculate refund.',
    };
};

/**
 * Format refund policy for display
 */
export const getRefundPolicyText = (): string => {
    return `
Refund Policy:
- More than 7 days before event: 100% refund
- 3-7 days before event: 75% refund
- 1-3 days before event: 50% refund
- Less than 24 hours before event: 25% refund
- After event start: No refund
    `.trim();
};

/**
 * Check if refund is eligible
 */
export const isRefundEligible = (eventDate: Date): boolean => {
    const now = new Date();
    return eventDate.getTime() > now.getTime();
};
