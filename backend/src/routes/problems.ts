import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db";
import { env } from "../env";
import { type AppType } from "../types";
import {
  generateProblemRequestSchema,
  type GenerateProblemResponse,
  submitAnswerRequestSchema,
  type SubmitAnswerResponse,
  skipProblemRequestSchema,
  type SkipProblemResponse,
  type GetHistoryResponse,
  toggleFavoriteRequestSchema,
  type ToggleFavoriteResponse,
  type GetStatsResponse,
  type Problem,
  type UserProfile,
} from "@shared/contracts";

const problemsRouter = new Hono<AppType>();

// Points awarded per difficulty
const POINTS = {
  EASY: 10,
  MEDIUM: 25,
  HARD: 50,
};

// Calculate level based on total points
function calculateLevel(points: number): string {
  if (points >= 2000) return "Expert";
  if (points >= 1000) return "Advanced";
  if (points >= 500) return "Intermediate";
  return "Beginner";
}

// Helper to transform DB problem to API problem
function transformProblem(dbProblem: {
  id: string;
  userProfileId: string;
  difficulty: string;
  field: string;
  statement: string;
  correctAnswer: string;
  explanation: string;
  hints: string;
  formulas: string | null;
  userAnswer: string | null;
  isCorrect: boolean | null;
  timeTaken: number | null;
  pointsAwarded: number;
  hintsUsed: number;
  status: string;
  isFavorite: boolean;
  createdAt: Date;
  completedAt: Date | null;
}): Problem {
  return {
    id: dbProblem.id,
    userProfileId: dbProblem.userProfileId,
    difficulty: dbProblem.difficulty,
    field: dbProblem.field,
    statement: dbProblem.statement,
    correctAnswer: dbProblem.correctAnswer,
    explanation: dbProblem.explanation,
    hints: JSON.parse(dbProblem.hints),
    formulas: dbProblem.formulas,
    userAnswer: dbProblem.userAnswer,
    isCorrect: dbProblem.isCorrect,
    timeTaken: dbProblem.timeTaken,
    pointsAwarded: dbProblem.pointsAwarded,
    hintsUsed: dbProblem.hintsUsed,
    status: dbProblem.status,
    isFavorite: dbProblem.isFavorite,
    createdAt: dbProblem.createdAt.toISOString(),
    completedAt: dbProblem.completedAt?.toISOString() ?? null,
  };
}

// Helper to transform DB profile to API profile
function transformProfile(dbProfile: {
  id: string;
  userId: string;
  occupation: string;
  learningGoal: string;
  interests: string;
  totalPoints: number;
  totalSolved: number;
  easyCorrect: number;
  easyTotal: number;
  mediumCorrect: number;
  mediumTotal: number;
  hardCorrect: number;
  hardTotal: number;
  currentStreak: number;
  longestStreak: number;
  level: string;
  lastActiveDate: Date | null;
}): UserProfile {
  return {
    id: dbProfile.id,
    userId: dbProfile.userId,
    occupation: dbProfile.occupation,
    learningGoal: dbProfile.learningGoal,
    interests: JSON.parse(dbProfile.interests),
    totalPoints: dbProfile.totalPoints,
    totalSolved: dbProfile.totalSolved,
    easyCorrect: dbProfile.easyCorrect,
    easyTotal: dbProfile.easyTotal,
    mediumCorrect: dbProfile.mediumCorrect,
    mediumTotal: dbProfile.mediumTotal,
    hardCorrect: dbProfile.hardCorrect,
    hardTotal: dbProfile.hardTotal,
    currentStreak: dbProfile.currentStreak,
    longestStreak: dbProfile.longestStreak,
    level: dbProfile.level,
    lastActiveDate: dbProfile.lastActiveDate?.toISOString() ?? null,
  };
}

// Generate problem using Claude API
async function generateProblemWithClaude(
  profile: { occupation: string; learningGoal: string; interests: string },
  difficulty: string
): Promise<{
  statement: string;
  correctAnswer: string;
  explanation: string;
  hints: string[];
  field: string;
  formulas: string | null;
}> {
  const apiKey = env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    // Fallback to sample problems if no API key
    console.log("⚠️ No Anthropic API key found, using sample problem");
    return generateSampleProblem(profile, difficulty);
  }

  const interests = JSON.parse(profile.interests) as string[];
  const selectedField = interests[Math.floor(Math.random() * interests.length)] || "General Math";
  const timestamp = Date.now();
  const uniqueId = Math.random().toString(36).substring(7);

  const systemPrompt = `You are an elite problem curator for top tech companies (Google, Meta, Amazon, NVIDIA, Microsoft). Generate MIND-BENDING, PSYCHOLOGICALLY CHALLENGING problems that test cognitive ability, logical reasoning, and problem-solving skills at the highest level.

CRITICAL REQUIREMENTS:
- Create UNIQUE problems using timestamp ${timestamp} and ID ${uniqueId}
- Problems MUST be intellectually stimulating and counterintuitive
- Require multi-dimensional thinking (logical, statistical, spatial, lateral)
- Test pattern recognition, edge case analysis, and cognitive flexibility
- Should make the solver think "Aha!" when they get it

User Context:
- Role: ${profile.occupation}
- Learning: ${profile.learningGoal}
- Interests: ${interests.join(", ")}
- Field: ${selectedField}
- Difficulty: ${difficulty}

Problem Categories (choose dynamically):
- Probability Paradoxes (Monty Hall, Birthday Problem variations)
- Graph Theory & Network Analysis
- Combinatorics & Counting Problems
- Logic Puzzles with Constraints
- Statistical Inference & Bayes
- Dynamic Programming Scenarios
- Game Theory & Optimal Strategy
- Information Theory & Entropy
- Physics-based Reasoning (mechanics, thermodynamics, EM)
- System Design Trade-offs

Difficulty Calibration:
- EASY: Counter-intuitive but solvable with careful reasoning (Google L3 level)
- MEDIUM: Multi-step logical chains, requires insight moment (Google L4-L5 level)
- HARD: Multiple interlocking constraints, expert-level reasoning (Google L6+ level)

MANDATORY STYLE REQUIREMENTS:
1. Start with a real-world scenario or thought experiment
2. Include subtle misdirection or common pitfalls
3. The obvious answer should be WRONG
4. Require genuine insight, not just calculation
5. Problem should be memorable and mind-expanding

Example Quality Benchmarks:
- "How many piano tuners are in Chicago?" (Fermi estimation)
- "Why are manhole covers round?" (Constraint analysis)
- "Expected coin flips until HH vs HT?" (Non-obvious probability)
- "Egg drop problem" (Dynamic programming)
- "Blue-eyed islanders" (Logic recursion)

Your response MUST be valid JSON:
{
  "statement": "Engaging scenario that poses a subtle, challenging question. Should be 2-4 sentences that set up the context and constraints clearly. Must feel like an interview question, not a textbook problem.",
  "correctAnswer": "Exact answer (number, short phrase, or specific value)",
  "explanation": "Multi-paragraph explanation that reveals the insight, walks through the solution methodology, explains why obvious approaches fail, and provides the elegant solution path. Should teach transferable problem-solving patterns.",
  "hints": [
    "Subtle hint that reframes perspective without giving away the answer",
    "Stronger hint that suggests the key insight or methodology",
    "Direct hint that guides toward the solution approach"
  ],
  "formulas": "Relevant equations, theorems, or frameworks (or null)"
}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: systemPrompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Claude API error: ${response.status} - ${errorText}`);
      return generateSampleProblem(profile, difficulty);
    }

    const data = (await response.json()) as {
      content: Array<{ type: string; text: string }>;
    };

    const textContent = data.content.find((c) => c.type === "text");
    if (!textContent) {
      console.error("❌ No text content in Claude response");
      return generateSampleProblem(profile, difficulty);
    }

    // Parse the JSON from Claude's response
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("❌ No JSON found in Claude response");
      return generateSampleProblem(profile, difficulty);
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      statement: string;
      correctAnswer: string;
      explanation: string;
      hints: string[];
      formulas: string | null;
    };

    return {
      ...parsed,
      field: selectedField,
    };
  } catch (error) {
    console.error("❌ Error generating problem with Claude:", error);
    return generateSampleProblem(profile, difficulty);
  }
}

// Sample problems as fallback
function generateSampleProblem(
  profile: { occupation: string; learningGoal: string; interests: string },
  difficulty: string
): {
  statement: string;
  correctAnswer: string;
  explanation: string;
  hints: string[];
  field: string;
  formulas: string | null;
} {
  const interests = JSON.parse(profile.interests) as string[];
  const selectedField = interests[Math.floor(Math.random() * interests.length)] || "General Math";

  const problems: Record<string, Record<string, any>> = {
    "General Math": {
      EASY: {
        statement:
          "You're conducting user interviews at a tech company. If you randomly sample users until you find 3 who have complained about a bug, what's the expected number of users you'll need to interview if 20% of users experienced the bug?",
        correctAnswer: "15",
        explanation:
          "This is a negative binomial problem. Expected value = r/p = 3/0.2 = 15. The counter-intuitive part is that you need to interview 15 users on average, not just 15 more after finding 3. The logic: each user has 20% chance, so finding 1 takes 5 interviews on average (1/0.2), thus finding 3 takes 3×5 = 15.",
        hints: ["Think about the expected value formula for repeated trials", "Consider how many trials it takes to find ONE success first", "Scale up for three successes"],
        formulas: "E(X) = r/p where r=successes needed, p=probability",
      },
      MEDIUM: {
        statement:
          "You have two identical-looking boxes. Box A contains 2 gold coins, Box B contains 1 gold and 1 silver coin. You randomly pick a box and randomly draw one coin from it - it's gold. What's the probability you picked Box A?",
        correctAnswer: "2/3",
        explanation:
          "This is Bayes' theorem in action. Naive answer is 1/2 (50%), but that's wrong! Let's think: There are 3 gold coins total (2 in A, 1 in B). If you drew gold, you drew one of these 3 coins with equal probability. 2 of the 3 gold coins are in Box A, so P(Box A | gold) = 2/3. Alternative: P(A|G) = P(G|A)×P(A) / P(G) = 1×0.5 / 0.75 = 2/3. The insight: seeing gold gives more evidence for Box A because it has MORE gold coins.",
        hints: ["Don't trust your initial intuition - this is a classic trap", "Consider ALL the gold coins in play", "Bayes' theorem: update your beliefs with new evidence"],
        formulas: "P(A|B) = P(B|A) × P(A) / P(B)",
      },
      HARD: {
        statement:
          "100 prisoners are each assigned a unique number from 1-100. In a room, 100 boxes are arranged, each containing one random number 1-100 (one number per box, all unique). Each prisoner may open 50 boxes trying to find their number. If ALL prisoners find their number, they go free. They can strategize beforehand but can't communicate during. Random guessing gives ~0% success. What strategy gives them ~31% chance?",
        correctAnswer: "Follow cycles/loops starting from their number",
        explanation:
          "The brilliant solution: Each prisoner starts at the box matching their number, opens it, then goes to the box matching the number inside, and repeats. This works because the boxes form permutation cycles. With random arrangement, the probability that the longest cycle is ≤50 is 1 - ln(2) ≈ 31%. Why it works: If max cycle ≤50, every prisoner finds their number within 50 tries by following their cycle. If any cycle >50, those prisoners fail. The key insight: prisoners' fates are correlated through cycle structure, not independent trials. This transforms 100 independent (1/2)^100 ≈ 0% events into ONE (31%) event of cycle structure.",
        hints: ["The trick is making their fates correlated, not independent", "Think about permutations and cycle structures", "Each prisoner should follow a deterministic path based on what they see"],
        formulas: "P(success) = 1 - H_n + H_{n/2} ≈ 1 - ln(2) ≈ 0.31 for n=100",
      },
    },
    Statistics: {
      EASY: {
        statement:
          "You're A/B testing a feature. Variant A has 1000 users with 5% conversion, Variant B has 1000 users with 6% conversion. Your PM says B is better. But the p-value is 0.25. What should you conclude?",
        correctAnswer: "Cannot conclude B is better - not statistically significant",
        explanation:
          "P-value of 0.25 means there's a 25% chance of seeing this difference (or larger) purely by random chance, even if the variants are truly identical. Standard significance threshold is p < 0.05. The observed difference (1%) could easily be noise. The trap: humans see '6% > 5%' and jump to conclusions. The insight: always check statistical significance before trusting observed differences, especially with small sample sizes. With larger samples, a 1% difference might become significant.",
        hints: ["What does p-value actually measure?", "Compare the p-value to standard significance thresholds", "Could this difference be due to random chance?"],
        formulas: "Typically require p < 0.05 for statistical significance",
      },
      MEDIUM: {
        statement:
          "You flip a coin repeatedly. What's the expected number of flips until you see HH (two heads in a row) versus HT (head then tail)?",
        correctAnswer: "HH: 6 flips, HT: 4 flips",
        explanation:
          "This is deeply counter-intuitive! Both are two-flip patterns, both have 1/4 probability, yet HH takes longer. Why? For HT: after any H, you either get T (done!) or H (restart). For HH: after first H, you get T (restart from scratch - you lost all progress!) or H (done!). The key difference: with HT, an unwanted H after the first H still keeps you in a useful state. With HH, an unwanted T after the first H forces you to fully restart. Mathematically: E(HH) = 2 + E(HH)/2 + 2 = 6. E(HT) = 2 + 1 = 4 (after H, you're done in 2 more flips on average). This has huge implications for pattern detection and sequence analysis.",
        hints: ["These two patterns are NOT equivalent despite same probability", "Think about what happens when you DON'T complete the pattern", "Do you get to keep partial progress or restart completely?"],
        formulas: "E(HH) = 6, E(HT) = 4 (requires Markov chain analysis)",
      },
      HARD: {
        statement:
          "You're analyzing a recommender system. With random recommendations, CTR is 1%. Your ML model shows 3% CTR. But 60% of users never click anything regardless of what they see. What's the CTR improvement for users who DO click?",
        correctAnswer: "400% improvement (1% → 5%)",
        explanation:
          "This tests understanding of conditional probability and heterogeneous populations. The 60% non-clickers are noise - they contribute 0% to both measurements. For the 40% who DO click: Random system gets 1% overall × (1/0.4) = 2.5% CTR among clickers. ML system gets 3% overall × (1/0.4) = 7.5% CTR among clickers. Wait, let me recalculate: If 60% never click, the 1% overall CTR comes from 40% of users. Among that 40%: baseline CTR = 1%/0.4 = 2.5%. New CTR = 3%/0.4 = 7.5%. Improvement: (7.5-2.5)/2.5 = 200%. Actually, reconsidering: if overall is 1% and 60% are 0%, then 0.4×X = 0.01, so X = 2.5% baseline for clickers. For 3% overall: 0.4×Y = 0.03, Y = 7.5%. Lift = 7.5/2.5 = 3x = 200% improvement. Hmm, but 1→2.5 is 150% improvement (1.5x), and 2.5→7.5 is 200% improvement (3x), wait: (7.5-1)/ 1 = 650%? Let me be precise: going from 2.5% to 7.5% is (7.5-2.5)/2.5 = 2 = 200% improvement. Or 3x the baseline. The answer depends on how you frame it: absolute improvement is 5 percentage points among clickers (2.5%→7.5%), relative improvement is 200% or 3x. Key insight: condition on the relevant population!",
        hints: ["Remove the noise population from your analysis", "Calculate CTR conditional on users who can actually click", "Be careful about how you measure 'improvement'"],
        formulas: "P(A|B) = P(A∩B) / P(B) - condition on relevant subset",
      },
    },
    Programming: {
      EASY: {
        statement:
          "You're optimizing Instagram feed ranking. Currently, the algorithm sorts all N posts by relevance score and shows the top K. This takes O(N log N). Your teammate suggests: 'We only need top K, not a full sort.' What's the optimal time complexity?",
        correctAnswer: "O(N + K log K) or O(N log K)",
        explanation:
          "The insight: full sorting is overkill when K << N. Use a min-heap of size K! Scan through all N posts, maintaining the top K in a heap. For each post: if heap size < K, add it (O(log K)). If heap full and post better than heap's minimum, replace min (O(log K)). Total: O(N log K) to process all posts, O(K log K) to extract final ranking = O(N log K + K log K) ≈ O(N log K) when K < N. Alternative: use Quickselect to partition around the Kth element in O(N) average, then sort those K elements in O(K log K) = O(N + K log K). For K=100, N=10000: full sort does 10000 log 10000 ≈ 133k operations. Heap does 10000 log 100 ≈ 66k operations. 2x speedup!",
        hints: ["Do you really need ALL posts sorted?", "Can you maintain just the top K efficiently?", "Think about heap data structures"],
        formulas: "Heap insertion/deletion: O(log K), Quickselect: O(N) average",
      },
      MEDIUM: {
        statement:
          "You're building real-time analytics. Users query 'show me my last 1000 events'. Events stream in at 10k/sec per user. Storing all events per user in a list has O(N) memory. How can you serve queries with O(1) memory per user while still providing exact last 1000 events?",
        correctAnswer: "Circular buffer with 1000 slots",
        explanation:
          "The elegant solution: maintain a fixed-size circular buffer (ring buffer) of 1000 elements per user. When a new event arrives and buffer is full, overwrite the oldest element (head pointer). Two pointers: head (next write position) and tail (oldest element). On query, return elements from tail to head, wrapping around. Memory: exactly 1000 events per user (O(1) per user, not O(N) where N is total events). Writes: O(1) - just update one slot and move head. Reads: O(1000) = O(1) for constant K. The trick: you don't need events older than 1000, so don't store them! This is how Apache Kafka, Redis Streams, and time-series DBs work internally. Bonus: this is cache-friendly (sequential memory access).",
        hints: ["You don't need unlimited history, just the last K events", "Fixed-size data structure can have O(1) memory per user", "Think about how you'd wrap around when reaching the end"],
        formulas: "Space: O(K) per user where K=buffer size, not O(N) total events",
      },
      HARD: {
        statement:
          "You're designing a distributed cache like Redis. Client A writes key 'user:123' = 'Alice' to server S1. Client B reads 'user:123' from server S2 and gets 'Bob' (stale data). How can you guarantee B sees A's write WITHOUT requiring all writes to go to one server (no single point of failure)?",
        correctAnswer: "Quorum reads/writes (W + R > N)",
        explanation:
          "This is the CAP theorem in action. Solution: Quorum-based replication. With N replicas, require W replicas to acknowledge writes and read from R replicas (taking the latest). If W + R > N, reads and writes MUST overlap at at least one replica. Example: N=3 servers, W=2, R=2. Write to servers A,B. Read from servers B,C. You're guaranteed to see the latest write from B. Why it works: W=2 means 2 servers have new data. R=2 means you read from 2 servers. With 3 total, you MUST hit at least one of the 2 up-to-date servers. The tradeoff: higher W means slower writes (wait for more acks), higher R means slower reads (query more servers), but stronger consistency. This is how DynamoDB, Cassandra work. For linearizability, need W + R > N. For eventual consistency, can use W=1, R=1 (fast, but stale reads possible).",
        hints: ["You need overlap between write and read sets", "Think about how many replicas must acknowledge writes vs reads", "What's the minimum overlap to guarantee consistency?"],
        formulas: "Quorum: W + R > N where W=write quorum, R=read quorum, N=replicas",
      },
    },
    Trading: {
      EASY: {
        statement:
          "A stock costs $100. You believe it will go to $130 (30% up) or $90 (10% down) with equal probability. Should you buy? Your friend says 'expected value is $110, so yes!' Is your friend correct?",
        correctAnswer: "Not necessarily - missing risk consideration",
        explanation:
          "Expected value = 0.5×130 + 0.5×90 = $110, which is $10 profit on average. BUT: this ignores risk and utility! If losing $10 is much worse for you than gaining $30 is good (e.g., you're near bankruptcy), you shouldn't take the bet even with positive EV. This is risk aversion. Also: opportunity cost matters. Could you invest $100 elsewhere risk-free for 5% = $105? Then you need more than $10 EV to justify the risk. Also: transaction costs, taxes, etc. The lesson: never make financial decisions on EV alone. Consider: (1) your risk tolerance, (2) utility function, (3) alternative investments, (4) Kelly criterion for bet sizing. Professional traders use Sharpe ratio (return/risk) not just raw return.",
        hints: ["Expected value isn't everything in financial decisions", "What about risk and volatility?", "Would you take this bet with your life savings?"],
        formulas: "EV = Σ(probability × outcome), but also consider Sharpe ratio = (return - risk_free) / volatility",
      },
      MEDIUM: {
        statement:
          "You're analyzing two trading strategies. Strategy A: 51% win rate, +1R per win, -1R per loss. Strategy B: 30% win rate, +3R per win, -1R per loss. Which has better expected value? Most traders fail this.",
        correctAnswer: "Both have same EV of +0.02R, but B has higher variance",
        explanation:
          "Strategy A: EV = 0.51×1 + 0.49×(-1) = 0.51 - 0.49 = +0.02R per trade. Strategy B: EV = 0.30×3 + 0.70×(-1) = 0.90 - 0.70 = +0.20R per trade. Wait, I miscalculated! Let me recalculate carefully: A: 0.51(1) + 0.49(-1) = 0.51 - 0.49 = 0.02. B: 0.30(3) + 0.70(-1) = 0.90 - 0.70 = 0.20. So B is 10x better! The insight: win rate doesn't matter much - payoff ratio does! Most traders chase high win rates (feels good psychologically) but ignore that small wins + big losses = ruin. Strategy B is a 'trend following' profile - lose often but win big. Strategy A is 'mean reversion' - win often but wins are small. The psychological trap: humans hate being wrong 70% of the time (Strategy B), even if it makes more money! Professional traders optimize for expectancy (win_rate × avg_win - loss_rate × avg_loss), not win rate.",
        hints: ["Don't focus only on win rate - size of wins/losses matters more!", "Calculate the full expected value per trade", "Win rate is psychologically satisfying but can be misleading"],
        formulas: "Expectancy = (W% × AvgWin) - (L% × AvgLoss) where W% + L% = 100%",
      },
      HARD: {
        statement:
          "You discover a trading signal with 60% accuracy. You have $10,000. Each trade costs $100, wins pay $200 (1:1 ratio), losses lose $100. How much should you bet per trade to maximize long-term growth without risking ruin?",
        correctAnswer: "20% of bankroll ($2,000 initially)",
        explanation:
          "This is the Kelly Criterion - one of the most important concepts in trading/gambling/risk management. Formula: f = (bp - q) / b where p=win prob (0.6), q=loss prob (0.4), b=odds (1). f = (1×0.6 - 0.4)/1 = 0.20 = 20% of bankroll per trade. Why? Kelly maximizes geometric growth rate while minimizing risk of ruin. Betting too much: even with edge, you can go broke due to variance. Betting too little: you don't capitalize on your edge. With 60% win rate at 1:1 odds, Kelly says bet 20%. If you started with $10k and bet 20% = $2k, after a win you have $12k and bet $2.4k next time (always 20%). After a loss from $10k, you have $8k and bet $1.6k next time. This adaptive sizing is KEY - it prevents ruin while maximizing growth. Many pro traders use 1/4 Kelly (5% here) to be more conservative. Without Kelly: betting fixed $100 or betting 100% both lead to suboptimal outcomes.",
        hints: ["There's an optimal bet size that maximizes long-term growth", "It's proportional to your edge and bankroll", "The bet size should adapt as your bankroll changes"],
        formulas: "Kelly Criterion: f = (bp - q)/b = (edge)/b, where edge = p×(1+b) - 1",
      },
    },
    Blockchain: {
      EASY: {
        statement:
          "Bitcoin network has 10-minute block time. A 51% attacker with 51% hash rate wants to rewrite the last 6 blocks. Assuming they started mining their secret chain when those blocks were published, how long will their chain probably be when it catches up?",
        correctAnswer: "Approximately 6 blocks (barely catches up)",
        explanation:
          "With 51% vs 49% hash rate, the attacker finds blocks slightly faster. In 60 minutes (6 blocks at 10min each), honest network mines 6 blocks. Attacker with 51% mines at 51/49 ≈ 1.04× speed, so they mine 6 × 1.04 ≈ 6.24 blocks. The attacker's chain is barely longer! This shows why 51% is the critical threshold - with 50%, you tie on average; with 51%, you slowly but surely win. With 60%, you'd mine 7.2 blocks to their 6, much more comfortable. This is why deeper reorgs need exponentially more hash rate or time. The key insight: 51% attack isn't instant - it's a slow probabilistic grind. Defending against it: wait for more confirmations (6 is standard, exchanges use 20+), or use finality gadgets (proof-of-stake).",
        hints: ["Compare the relative mining speeds", "They need to mine FASTER, not just match the honest chain", "How many blocks does 51% hash rate produce vs 49%?"],
        formulas: "Blocks mined ≈ time × (hash_rate / total_hash_rate), attacker/honest ratio ≈ 51/49",
      },
      MEDIUM: {
        statement:
          "Ethereum's gas price is set by auction (EIP-1559). Base fee is 50 gwei, you set max fee 100 gwei and tip 10 gwei. Block is only 40% full. How much do you actually pay, and why does this mechanism reduce fee volatility?",
        correctAnswer: "60 gwei (base 50 + tip 10), mechanism burns base fee and adjusts it",
        explanation:
          "You pay: base_fee (50) + tip (10) = 60 gwei. Your max_fee (100) is just a ceiling. The base fee (50) is BURNED (removed from supply), tip goes to miner. Block is 40% full (below target 50%), so next block's base fee will DECREASE. The brilliance: (1) Users no longer need to guess prices - just set a reasonable max_fee and tip, (2) Base fee adjusts algorithmically based on congestion (>50% full → increase by 12.5%, <50% full → decrease), (3) Burning creates deflationary pressure when usage is high, (4) Separating tip from base fee means miners can't manipulate fees as easily. Before EIP-1559: gas prices spiked 10-100× during congestion because users bid against each other blindly. After: base fee rises predictably, and tips stay small. This is elegant mechanism design that aligns incentives.",
        hints: ["Your actual payment isn't always your max fee", "The base fee is burned, not given to miners", "Block fullness determines how base fee adjusts"],
        formulas: "Actual_fee = min(max_fee, base_fee + priority_fee), base_fee Δ% = 12.5% × (block_fullness - 50%) / 50%",
      },
      HARD: {
        statement:
          "A proof-of-stake chain has 32 ETH minimum stake. Total staked: 16 million ETH (500k validators). Validator annual reward: 4%. An attacker wants to perform a double-spend attack. What's the COST (not probability) of such an attack?",
        correctAnswer: "At least 10.67 million ETH ($21+ billion) to acquire 1/3+ stake",
        explanation:
          "In PoS, attacking requires controlling ≥1/3 of stake (for safety faults) or 1/2+ (for liveness). Let's analyze 1/3 attack: Need 5.33M ETH (1/3 of 16M). At $2000/ETH, that's $10.67 billion! But it gets worse: (1) Buying that much would push price up 10-100× due to market depth/slippage, (2) You'd need to lock it for months (unstaking delay), (3) If detected, the network would socially slash you (hard fork to remove your stake), (4) The attack would crash the token price, destroying your investment. So actual cost: $10-100B+ and probable total loss. Compare to PoW: Bitcoin 51% attack needs $10B in hardware + electricity, but you can repurpose the hardware after. PoS is more secure economically! The attacker loses their stake + opportunity cost. This is 'nothing at stake' problem solved via slashing. Key insight: economic security in PoS comes from the attacker having to BUY and LOCK capital, not just rent it.",
        hints: ["Calculate how much stake is needed to control 1/3 or more", "Include the market impact of buying that much", "Consider what happens to the attacker's stake if they're caught"],
        formulas: "Attack cost ≈ (stake% needed) × (total staked) × (token price) × (market depth multiplier) + (slashing penalties)",
      },
    },
  };

  const fieldProblems = problems[selectedField] || problems["General Math"];
  const difficultyProblem = (fieldProblems?.[difficulty] || fieldProblems?.["EASY"] || problems["General Math"]!["EASY"])!;

  return {
    ...difficultyProblem,
    field: selectedField,
  };
}

// ============================================
// POST /api/problems/generate - Generate a new problem
// ============================================
problemsRouter.post(
  "/generate",
  zValidator("json", generateProblemRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      console.log("❌ [Problems] Unauthorized access attempt");
      return c.json(
        { success: false, message: "Unauthorized" } satisfies GenerateProblemResponse,
        401
      );
    }

    const profile = await db.userProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      console.log("❌ [Problems] No profile found for user");
      return c.json(
        { success: false, message: "Please complete onboarding first" } satisfies GenerateProblemResponse,
        400
      );
    }

    const { difficulty } = c.req.valid("json");
    console.log(`📝 [Problems] Generating ${difficulty} problem for user: ${user.id}`);

    // Generate problem
    const problemData = await generateProblemWithClaude(profile, difficulty);

    // Save to database
    const problem = await db.problem.create({
      data: {
        userProfileId: profile.id,
        difficulty,
        field: problemData.field,
        statement: problemData.statement,
        correctAnswer: problemData.correctAnswer,
        explanation: problemData.explanation,
        hints: JSON.stringify(problemData.hints),
        formulas: problemData.formulas,
        status: "pending",
      },
    });

    console.log(`✅ [Problems] Problem created: ${problem.id}`);

    return c.json({
      success: true,
      problem: transformProblem(problem),
    } satisfies GenerateProblemResponse);
  }
);

// ============================================
// POST /api/problems/submit - Submit answer
// ============================================
problemsRouter.post(
  "/submit",
  zValidator("json", submitAnswerRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      return c.json(
        {
          success: false,
          isCorrect: false,
          pointsAwarded: 0,
          explanation: "",
          correctAnswer: "",
          message: "Unauthorized",
        } satisfies SubmitAnswerResponse,
        401
      );
    }

    const { problemId, userAnswer, timeTaken, hintsUsed } = c.req.valid("json");

    const problem = await db.problem.findUnique({
      where: { id: problemId },
      include: { userProfile: true },
    });

    if (!problem || problem.userProfile.userId !== user.id) {
      return c.json(
        {
          success: false,
          isCorrect: false,
          pointsAwarded: 0,
          explanation: "",
          correctAnswer: "",
          message: "Problem not found",
        } satisfies SubmitAnswerResponse,
        404
      );
    }

    // Check answer (case-insensitive, trim whitespace)
    const isCorrect =
      userAnswer.trim().toLowerCase() === problem.correctAnswer.trim().toLowerCase();

    // Calculate points (reduce points for hints used)
    const basePoints = POINTS[problem.difficulty as keyof typeof POINTS] || 10;
    const hintPenalty = Math.min(hintsUsed * 0.2, 0.6); // Max 60% penalty
    const pointsAwarded = isCorrect ? Math.round(basePoints * (1 - hintPenalty)) : 0;

    // Update problem
    await db.problem.update({
      where: { id: problemId },
      data: {
        userAnswer,
        isCorrect,
        timeTaken,
        hintsUsed,
        pointsAwarded,
        status: "completed",
        completedAt: new Date(),
      },
    });

    // Update user stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastActive = problem.userProfile.lastActiveDate;
    const wasActiveYesterday =
      lastActive &&
      new Date(lastActive).toDateString() ===
        new Date(Date.now() - 86400000).toDateString();
    const isNewDay =
      !lastActive || new Date(lastActive).toDateString() !== today.toDateString();

    let newStreak = problem.userProfile.currentStreak;
    if (isNewDay) {
      newStreak = wasActiveYesterday ? newStreak + 1 : 1;
    }

    const updateData: Record<string, number | string | Date> = {
      totalPoints: problem.userProfile.totalPoints + pointsAwarded,
      lastActiveDate: new Date(),
      currentStreak: newStreak,
      longestStreak: Math.max(newStreak, problem.userProfile.longestStreak),
    };

    if (isCorrect) {
      updateData.totalSolved = problem.userProfile.totalSolved + 1;
    }

    // Update difficulty-specific stats
    if (problem.difficulty === "EASY") {
      updateData.easyTotal = problem.userProfile.easyTotal + 1;
      if (isCorrect) updateData.easyCorrect = problem.userProfile.easyCorrect + 1;
    } else if (problem.difficulty === "MEDIUM") {
      updateData.mediumTotal = problem.userProfile.mediumTotal + 1;
      if (isCorrect) updateData.mediumCorrect = problem.userProfile.mediumCorrect + 1;
    } else if (problem.difficulty === "HARD") {
      updateData.hardTotal = problem.userProfile.hardTotal + 1;
      if (isCorrect) updateData.hardCorrect = problem.userProfile.hardCorrect + 1;
    }

    // Update level
    updateData.level = calculateLevel(problem.userProfile.totalPoints + pointsAwarded);

    await db.userProfile.update({
      where: { id: problem.userProfile.id },
      data: updateData,
    });

    console.log(
      `✅ [Problems] Answer submitted for ${problemId}: ${isCorrect ? "Correct" : "Incorrect"}`
    );

    return c.json({
      success: true,
      isCorrect,
      pointsAwarded,
      explanation: problem.explanation,
      correctAnswer: problem.correctAnswer,
    } satisfies SubmitAnswerResponse);
  }
);

// ============================================
// POST /api/problems/skip - Skip a problem
// ============================================
problemsRouter.post(
  "/skip",
  zValidator("json", skipProblemRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      return c.json({ success: false, message: "Unauthorized" } satisfies SkipProblemResponse, 401);
    }

    const { problemId } = c.req.valid("json");

    const problem = await db.problem.findUnique({
      where: { id: problemId },
      include: { userProfile: true },
    });

    if (!problem || problem.userProfile.userId !== user.id) {
      return c.json({ success: false, message: "Problem not found" } satisfies SkipProblemResponse, 404);
    }

    await db.problem.update({
      where: { id: problemId },
      data: { status: "skipped" },
    });

    console.log(`⏭️ [Problems] Problem skipped: ${problemId}`);

    return c.json({ success: true } satisfies SkipProblemResponse);
  }
);

// ============================================
// GET /api/problems/history - Get problem history
// ============================================
problemsRouter.get("/history", async (c) => {
  const user = c.get("user");

  if (!user) {
    return c.json({ problems: [], total: 0 } satisfies GetHistoryResponse);
  }

  const profile = await db.userProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    return c.json({ problems: [], total: 0 } satisfies GetHistoryResponse);
  }

  const difficulty = c.req.query("difficulty");
  const field = c.req.query("field");
  const status = c.req.query("status");
  const limit = parseInt(c.req.query("limit") || "50");
  const offset = parseInt(c.req.query("offset") || "0");

  const where: Record<string, any> = { userProfileId: profile.id };
  if (difficulty) where.difficulty = difficulty;
  if (field) where.field = field;
  if (status) where.status = status;

  const [problems, total] = await Promise.all([
    db.problem.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
    db.problem.count({ where }),
  ]);

  return c.json({
    problems: problems.map(transformProblem),
    total,
  } satisfies GetHistoryResponse);
});

// ============================================
// POST /api/problems/favorite - Toggle favorite
// ============================================
problemsRouter.post(
  "/favorite",
  zValidator("json", toggleFavoriteRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      return c.json(
        { success: false, isFavorite: false } satisfies ToggleFavoriteResponse,
        401
      );
    }

    const { problemId } = c.req.valid("json");

    const problem = await db.problem.findUnique({
      where: { id: problemId },
      include: { userProfile: true },
    });

    if (!problem || problem.userProfile.userId !== user.id) {
      return c.json(
        { success: false, isFavorite: false } satisfies ToggleFavoriteResponse,
        404
      );
    }

    const updated = await db.problem.update({
      where: { id: problemId },
      data: { isFavorite: !problem.isFavorite },
    });

    return c.json({
      success: true,
      isFavorite: updated.isFavorite,
    } satisfies ToggleFavoriteResponse);
  }
);

// ============================================
// GET /api/problems/stats - Get user stats
// ============================================
problemsRouter.get("/stats", async (c) => {
  const user = c.get("user");

  if (!user) {
    return c.json({
      profile: null,
      recentActivity: [],
      fieldStats: [],
    } satisfies GetStatsResponse);
  }

  const profile = await db.userProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    return c.json({
      profile: null,
      recentActivity: [],
      fieldStats: [],
    } satisfies GetStatsResponse);
  }

  // Get recent activity (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentProblems = await db.problem.findMany({
    where: {
      userProfileId: profile.id,
      completedAt: { gte: sevenDaysAgo },
    },
    select: { completedAt: true },
  });

  // Group by date
  const activityMap: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateKey = date.toISOString().split("T")[0];
    if (dateKey) {
      activityMap[dateKey] = 0;
    }
  }

  recentProblems.forEach((p) => {
    if (p.completedAt) {
      const dateKey = p.completedAt.toISOString().split("T")[0];
      if (dateKey && activityMap[dateKey] !== undefined) {
        activityMap[dateKey]++;
      }
    }
  });

  const recentActivity = Object.entries(activityMap)
    .map(([date, count]) => ({ date, count }))
    .reverse();

  // Get field stats
  const allProblems = await db.problem.findMany({
    where: {
      userProfileId: profile.id,
      status: "completed",
    },
    select: { field: true, isCorrect: true },
  });

  const fieldMap: Record<string, { correct: number; total: number }> = {};
  allProblems.forEach((p) => {
    if (!fieldMap[p.field]) {
      fieldMap[p.field] = { correct: 0, total: 0 };
    }
    const fieldData = fieldMap[p.field];
    if (fieldData) {
      fieldData.total++;
      if (p.isCorrect) fieldData.correct++;
    }
  });

  const fieldStats = Object.entries(fieldMap).map(([field, stats]) => ({
    field,
    ...stats,
  }));

  return c.json({
    profile: transformProfile(profile),
    recentActivity,
    fieldStats,
  } satisfies GetStatsResponse);
});

export { problemsRouter };
