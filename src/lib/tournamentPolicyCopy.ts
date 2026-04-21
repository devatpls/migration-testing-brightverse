export interface TournamentFeePolicyInput {
  entry_fee_points: number;
  entry_fee_aed: number;
}

function getFeeAmountLabel({ entry_fee_points, entry_fee_aed }: TournamentFeePolicyInput) {
  const hasPointsFee = entry_fee_points > 0;
  const hasAedFee = entry_fee_aed > 0;

  if (hasPointsFee && hasAedFee) {
    return `${entry_fee_points.toLocaleString()} BP and ${entry_fee_aed} AED entry fees are`;
  }

  if (hasPointsFee) {
    return `${entry_fee_points.toLocaleString()} BP entry fee is`;
  }

  if (hasAedFee) {
    return `${entry_fee_aed} AED entry fee is`;
  }

  return null;
}

export function getJoinTournamentPolicyNotice(input: TournamentFeePolicyInput) {
  const feeAmountLabel = getFeeAmountLabel(input);

  if (!feeAmountLabel) {
    return 'You can leave later if needed.';
  }

  return `Important: Your ${feeAmountLabel} non-refundable after registration.`;
}

export function getLeaveTournamentPolicyNotice(input: TournamentFeePolicyInput) {
  const feeAmountLabel = getFeeAmountLabel(input);

  if (!feeAmountLabel) {
    return 'You will lose your spot in this tournament.';
  }

  return `You will lose your spot in this tournament. Your ${feeAmountLabel} non-refundable after registration.`;
}
