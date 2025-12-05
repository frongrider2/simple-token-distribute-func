type Event = [string, number, number];

export const TOTAL_REWARD = 10000;
export const DESTRIBUTION_INTERVAL_SEC = 3600;
export const REWARD_AMOUNT_PER_SEC = TOTAL_REWARD / DESTRIBUTION_INTERVAL_SEC;

function formatNumber(num: number, decimal: number) {
  const factor = Math.pow(10, decimal);
  return Math.floor(num * factor) / factor;
}

function getTotalShared(share_accumulate: Record<string, number>) {
  return Object.values(share_accumulate).reduce((sum, value) => sum + value, 0);
}

export function calculateReward(events: Event[]): Record<string, number> {
  const reward_result: Record<string, number> = {};

  const share_accumulate: Record<string, number> = {};

  let current_t = 0;

  while (current_t < DESTRIBUTION_INTERVAL_SEC) {
    events.forEach((event, event_index) => {
      const event_user = event[0];
      const event_timestamp = Number(event[1]);
      const event_share_adjust = Number(event[2]);
      if (isNaN(event_timestamp) || isNaN(event_share_adjust)) {
        throw new Error(
          `Event format error: cannot convert timestamp (${event[1]}) or share adjust (${event[2]}) to number`
        );
      }

      if (event_timestamp === current_t) {
        if (!share_accumulate[event_user]) {
          share_accumulate[event_user] = 0;
        }
        share_accumulate[event_user] =
          share_accumulate[event_user] + event_share_adjust;

        // events.splice(event_index, 1);
      }
    });

    const total_current_share = getTotalShared(share_accumulate);

    const entries = Object.entries(share_accumulate);
    for (const [user, user_current_share] of entries) {
      if (total_current_share < 0) {
        throw new Error(
          `Total current share is less than 0: ${total_current_share}`
        );
      }

      const reward =
        (user_current_share / total_current_share) * REWARD_AMOUNT_PER_SEC;

      if (!reward_result[user]) {
        reward_result[user] = 0;
      }

      // console.log(
      //   `${current_t} ${user} : ${reward} (${user_current_share} / ${total_current_share})`
      // );

      reward_result[user] = reward_result[user] + reward;
    }

    current_t++;
  }

  // Convert reward_result to an array and format numbers (3 decimals)
  const resultArray = Object.entries(reward_result)
    .map(([user, amount]) => ({
      user,
      reward: formatNumber(amount, 3),
    }))
    .sort((a, b) => a.reward - b.reward);

  let sum_reward = 0;

  const result_format: Record<string, number> = {};

  resultArray.forEach((user_reward, index) => {
    if (index === resultArray.length - 1) {
      result_format[user_reward.user] = TOTAL_REWARD - sum_reward;
    } else {
      result_format[user_reward.user] = user_reward.reward;
      sum_reward += user_reward.reward;
    }
  });

  return result_format;
}

export function main() {
  // console.log(formatNumber(5006.882000000193, 3));
  const result = calculateReward([
    ['A', 0, 2],
    ['B', 0, 1],
    ['C', 0, 3],
    ['A', 10, -1],
  ]);

  console.log(result);
}

if (require.main === module) {
  main();
}
