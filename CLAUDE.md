# CLAUDE.md: UK retirement calculator (implementation handover)

This file is the handover from the planning session. Read it fully before writing code. Everything in "Decisions already made" is settled: do not reopen it unless it blocks you, and if it does, ask the user once and record the answer in the README.

## 1. Context

- **What:** an engineering take-home for My Money Matters (UK employer financial-wellbeing company; pension top-ups, savings, education, automated each payday). Build a small web app: front end and back end.
- **User story:** as an employee I enter a few details about my pay, my pension and the income I'd like in retirement, so I can see whether I'm on track and how much more I'd need to save each month if I'm not.
- **Audience:** UK employees, many already worried about money. Plain English, honest about uncertainty, never alarming without a next step.
- **In scope (from the brief):** one person with one pension pot; income before and after State Pension age; basic-rate tax relief on the person's own contributions; projections in today's money; input validation with clear error messages. Anything else is our call, and exclusions must be explained in the README.
- **Time box:** about 3 hours, hard stop at 4. Leave time to check numbers and write the README. When time is up, stop and put "what I'd do next" in the README. Good decisions beat polish.
- **Deliverables:** a Git repo with meaningful commit history (commit after each logical step), and a README covering: how to run; assumptions and the questions we'd have asked; decisions and trade-offs; how we know the numbers are right; what we'd do next; roughly how long it took. Optionally AI session exports.
- **Legal line:** figures are illustrations, not financial advice. Show this on the page.
- **Follow-up:** a 45 to 60 minute call walking through decisions and AI use. Prefer choices that are easy to explain.

## 2. Decisions already made (do not reopen)

| Topic | Decision |
|---|---|
| Income target | After tax, in today's money. Reflect it back as a share of current take-home pay. No fixed replacement rate. |
| Region | User chooses Scotland or rest of UK (England, Wales, Northern Ireland share bands). Scottish bands apply to wages and pension income. |
| Output | A range: three scenarios (cautious, central, optimistic), shown as a list, each with its own verdict. Rows also select the chart scenario. |
| Inputs | 8 core inputs; everything else in collapsed "Advanced". |
| Real terms | Everything in today's money. Real return, not inflated withdrawals. Target income constant in real terms for life. |
| Inflation | 2% CPI, one value for all scenarios. |
| Growth | 2%, 5%, 8% nominal (cautious, central, optimistic), same before and after retirement. |
| Contribution input | Headline percentage of salary (gross of relief). Take-home cost shown in pounds. Other entry modes are future work (Advanced only if cheap). |
| Earnings basis | Default: qualifying earnings (band £6,240 to £50,270). Advanced toggle: full salary. |
| Relief | Basic-rate relief at source: £80 paid becomes £100 in the pot. Take-home cost = 80% of gross contribution. |
| Employer | Fixed percentage plus optional match (ratio default 1:1) with a cap, same earnings basis. |
| State Pension | Full new State Pension, full NI record assumed, claimed at State Pension age, no deferral, constant in real terms. No override in this version. |
| State Pension age | Current law, from full date of birth. Cautious scenario adds a shift (open item, default 12 months). |
| Retirement age | User input, minimum 57. Protected pension ages excluded. |
| Tax-free cash | 25% of every withdrawal is tax-free. Lump sum allowance ignored (warn if projected pot is above about £1.07m). Emergency tax ignored. |
| Already at or past retirement age | Reject with a clear message. |
| Architecture | All calculation in the browser. Back end serves versioned, validated assumptions and holds no user data. |
| Persistence | Inputs in sessionStorage (not localStorage), wrapped in try/catch. Nothing saved on the server. |
| Config | Versioned file with source and as-of date per value. Never fetched from external sites at runtime. |
| Stack | TypeScript everywhere. React + Vite front end. Node + Express back end. Zod for the shared schema. Vitest for tests. |
| Rounding | Full precision internally; round only for display. Tests compare to within 1 penny. |
| Testing scope | Boundary tests, unit tests, a few hand-checked cases, a self-consistency check on the solver. Fuller verification goes in the README as "next steps". |

## 3. Prioritised feature list

Build in this order. Do not start a lower tier until the one above works end to end.

| Tier | ID | Feature |
|---|---|---|
| P0 | F1 | Assumptions config + Express endpoint + Zod schema, validated at startup |
| P0 | F2 | Calculation engine (pure TypeScript package) with unit and boundary tests |
| P0 | F3 | Input form with validation, warnings, advanced settings |
| P0 | F4 | Scenario list (status, gap, extra to save, age the pot lasts to) |
| P0 | F5 | "What we assumed" panel and disclaimer |
| P0 | F6 | sessionStorage persistence |
| P0 | F7 | Edge states: on track, not reachable by saving alone, pot runs out, assumptions failed to load, stale config |
| P1 | F8 | Chart: projected vs required pot, shaded gap, scenario selection from the list, contribution slider |
| P1 | F9 | Retirement income breakdown per phase |
| P1 | F10 | Chart data table and basic accessibility checks |
| P2 stretch | F11 | Employer match nudge |
| P2 stretch | F12 | Levers: retire later / lower target ("retire 2 years later closes £X of the gap") |
| Last | F13 | README (write sections as you go, finish with time to spare) |

Suggested time split (about 3.5 hours): setup 15 min; config + API 15; engine + tests 70; form + list 45; chart + slider 35; states, assumptions panel, persistence 20; README 25; buffer 15.

## 4. Repository and commands

npm workspaces monorepo:

```
packages/shared/    Zod schemas and types (assumptions file, engine input and output)
packages/engine/    Pure TypeScript calculation. No DOM, no HTTP, no Date.now (today is injected)
apps/server/        Express: GET /api/assumptions, GET /health, serves built web app in production
apps/web/           React + Vite
config/             assumptions.2026-27.json (read by server)
```

Root scripts to provide: `npm run dev` (server + web together, Vite proxies /api), `npm test`, `npm run build`, `npm start` (serves production build). The README's "how to run" must work from a clean clone with these commands only.

Tooling: Node LTS, TypeScript strict mode, ESLint and Prettier (light config), Vitest, React Testing Library. Charting: Recharts is acceptable for speed; hand-rolled SVG is fine if it is faster for the shaded gap. Do not add a database or auth.

## 5. Inputs

| # | Field | Type and range | Hint / behaviour |
|---|---|---|---|
| 1 | Date of birth | Full date (day, month, year) | Needed in full because State Pension age cohorts change on the 6th of the month. |
| 2 | Where you live | Scotland / Rest of UK (England, Wales, Northern Ireland) | Required, no default. |
| 3 | Yearly salary before tax | £, greater than 0 | |
| 4 | Current pension pot | £, 0 or more | |
| 5 | Your contribution | % of salary, 0 to 100 | "% of your qualifying earnings. Check your payslip or pension statement." |
| 6 | Employer contribution | Fixed %, plus "Does your employer match your contributions?" Yes/No; if Yes: cap % (and ratio in Advanced) | Fixed % default 3 ("most employers pay at least 3%"), editable. Show cap field only if Yes. |
| 7 | Age you'd like to retire | Integer, 57 to 75 | |
| 8 | Income you'd like in retirement | £ a year (or month, with toggle), after tax, today's money | Show "that's X% of your current take-home" using the engine's take-home estimate (income tax only; see section 7.8). |

**Advanced (collapsed):** plan-end age (default 95); nominal growth per scenario; inflation; annual fee; earnings basis (qualifying earnings / full salary); match ratio (default 1); optionally contribution in £ per month.

Behaviour:
- Validate on blur. Errors inline next to the field, never in a top banner. Each error says what is wrong and how to fix it. Warnings use a different style and never block.
- Results are computed synchronously whenever the form is valid. If any hard error exists, hide results and show "Fix the highlighted fields to see your results". Never show stale numbers for invalid input.
- Persist valid-or-not raw input to sessionStorage under a versioned key (for example `rc.inputs.v1`). On load, restore it; ignore it if the version or shape does not match.

### Validation rules

Hard errors (block):

| Rule | Message (adapt wording, keep the intent) |
|---|---|
| DOB invalid, in the future, or age under 18 | "Enter a valid date of birth. You must be 18 or over." |
| Region not chosen | "Choose where you live." |
| Salary missing, 0 or negative | "Enter your yearly salary before tax, more than £0." |
| Pot missing or negative | "Enter your current pension pot. Use £0 if you have none." |
| Own % negative or over 100 | "Enter a percentage between 0 and 100." |
| Own plus employer gross contributions above the annual allowance (£60,000) | "Total pension contributions can't exceed the £60,000 yearly allowance." |
| Employer % negative or over 100; match cap negative or over 100 | Same style. |
| Retirement age below 57 | "Retirement age must be 57 or older. Pensions can't normally be accessed earlier." |
| Retirement age at or below current age | "You're already at or past this retirement age. This calculator is for planning ahead." |
| Retirement age above 75 | "Choose a retirement age of 75 or younger." |
| Target income missing or 0 or negative | "Enter the yearly income you'd like after tax." |
| Plan-end age not above retirement age (Advanced) | "The plan must end after you retire." |

Warnings (calculate anyway):
- Salary under £6,240 (no qualifying earnings, so zero contributions on that basis) or under £10,000 (not auto-enrolled; may opt in).
- Own percentage above about 30%, or pot above about 40 times salary (probable typo).
- Target above current take-home pay, or below the full State Pension.
- Projected pot at retirement above about £1.07m (tax-free cash cap may bind; not modelled).
- Advanced: negative real growth, or fee above growth.

## 6. Output behaviour

### 6.1 Scenario list (F4)

One row per scenario, in order: cautious, central, optimistic.

| Column | Content |
|---|---|
| Scenario | Name, plus a short descriptor (growth rate; later State Pension age if different) |
| Status | Icon plus words (never colour alone): "On track", "Short", or "Not reachable by saving alone" |
| At retirement | "£X short" or "£X ahead", in today's money |
| Extra to save | "About £X a month less in your pay" (take-home cost), with "(£Y reaches your pot)". "Nothing needed" if on track. |
| Pot lasts to | Depletion age, or "95+" style text using the plan-end age if it lasts |

Rules: on track when projected pot at retirement is at least the required pot. Extra to save is never negative. If the required contribution is infeasible (exceeds salary or the allowance), show "Not reachable by saving alone" and suggest later retirement or a lower target; never show an impossible figure. Selecting a row selects the chart scenario. An optional one-line summary ("On track in 2 of 3 scenarios") may sit above the list, but the list carries the information.

### 6.2 Chart (F8)

X axis: age from current age to plan-end age. Y axis: pot value in today's money. For the selected scenario:
- **Projected line:** pot on the current (slider) contribution. Rises to retirement, then falls as the target income is drawn. Slope eases at State Pension age.
- **Required line:** pot path using the solved contribution x*, ending near zero at the plan-end age.
- **Gap:** shaded area between the lines plus a bracket labelled with the shortfall (or surplus) at retirement.
- **Markers:** retirement age, State Pension age (scenario-specific), depletion age if the projected pot runs out, plan-end age.
- **Slider:** the user's own contribution. Shows percent, gross £ a month and take-home cost £ a month, take-home as the primary label. Moves only the projected line (the required line does not depend on current contribution). Updates the list too. Keyboard operable. Range 0 to the larger of 30% and the entered value, capped by feasibility.
- Do not depend on colour alone (distinct dash patterns, direct labels). Provide the data table (F10) beneath.
- If x* is unreachable, draw only the projected line and show the message.

### 6.3 Retirement income breakdown (F9)

For the selected scenario, two phases: retirement to State Pension age (if any), and State Pension age onward. For each: target net income, State Pension (gross), pension withdrawal (gross), and income tax. Annual figures, today's money.

### 6.4 Assumptions panel (F5)

Always visible and expandable. Lists every value in use (scenario growth, inflation, fee, plan-end age, State Pension amount and age used, tax year, earnings basis) with the config's as-of date and version. Includes the "illustration, not financial advice" line and the data-stays-on-your-device line.

### 6.5 States (F7)
- **Loading assumptions:** skeleton or neutral message; the form is usable.
- **Assumptions failed to load or failed validation:** blocking error with retry. No fallback numbers.
- **Stale config:** if today's date is outside the config's valid tax year, show a visible notice that figures may be out of date.
- **On track:** no "extra" figure. Optionally nudge the user towards the levers.
- **Pot runs out early:** depletion age in the list and on the chart.

### 6.6 Stretch features
- **Employer match nudge (F11):** if match is enabled and own percentage times ratio is below the cap, show the employer money not being claimed: (cap minus claimed match %) × earnings basis, per year and per month, and the own percentage needed to claim it in full (cap divided by ratio).
- **Levers (F12):** re-run the engine with retirement age +1 to +5 and with the target reduced in steps; show the change in shortfall and in extra to save. Pure engine calls, no new maths.

## 7. Calculation model (engine)

All amounts in today's money (£). Timeline in months. The engine is a set of pure functions. `project(inputs, assumptions, today) → ProjectionResult`. No I/O, no clock access inside.

### 7.1 Definitions
- `a0` current age in years from full DOB and `today`. `R` retirement age (integer). `S` State Pension age in years (with months) from DOB lookup, plus the scenario shift. `E` plan-end age.
- Months to retirement `N = round((R - a0) * 12)`. Phase 1 months (retirement to State Pension age) `K1 = max(0, round((S - R) * 12))`. Phase 2 months `K2 = max(0, round((E - max(R, S)) * 12))`.
- Real annual return `r = (1 + g - fee) / (1 + i) - 1`, with `g` the scenario's nominal growth, `i` inflation. Monthly `rm = (1 + r)^(1/12) - 1`. Fee is one annual deduction from `g`.

### 7.2 Contributions
- Earnings base `B`: qualifying earnings `max(0, min(salary, 50270) - 6240)` by default, or `salary` with the toggle.
- `own_gross_annual = own% × B` (this is the headline contribution that includes relief). `own_take_home_annual = 0.8 × own_gross_annual`.
- `match% = min(own% × ratio, cap%)` if matching, else 0. `employer_annual = (fixed% + match%) × B`.
- Monthly contribution into the pot `c = (own_gross_annual + employer_annual) / 12`.
- If `B = 0`, contributions on a percentage basis are zero; show the warning. The solver may still compute an extra voluntary contribution in pounds (employer part stays 0).

### 7.3 Accumulation
Simulate monthly with end-of-month contributions: `pot[t+1] = pot[t] * (1 + rm) + c`, from `pot[0] = current pot`, for `N` months. Do not use a closed-form annuity factor (it divides by the rate and breaks at 0). Simulation is trivially fast.

### 7.4 Tax
- `incomeTax(taxable, region)`: piecewise bands with personal allowance £12,570. The allowance taper above £100,000 is ignored.
- Rest of UK: 20% to £50,270, 40% to £125,140, 45% above.
- Scotland (2026/27): starter 19% £12,571 to £16,537, basic 20% to £29,526, intermediate 21% to £43,662, higher 42% to £75,000, advanced 45% to £125,140, top 48% above.
- State Pension is taxable income.
- With annual State Pension `SP` and annual gross pension withdrawal `W`: taxable `= SP + 0.75 × W` (25% of each withdrawal is tax-free). Net `= SP + W - incomeTax(taxable)`.
- `grossWithdrawalForNet(target, SP, region)`: net is increasing in `W`, so solve by bisection (about 100 iterations, tolerance 0.005) on `[0, 10 × target + 100000]`. Return 0 if `SP`'s own net already meets the target.
- Phase 1 uses `SP = 0`. Phase 2 uses the State Pension amount from config (annual, constant in real terms).

### 7.5 Required pot at retirement
`w1 = grossWithdrawalForNet(target, 0)`, `w2 = grossWithdrawalForNet(target, SP)`. Monthly withdrawals `w1/12` for `K1` months then `w2/12` for `K2` months. Compute the required pot by backward recursion: `pot = 0; for k = K-1 down to 0: pot = (pot + w_k) / (1 + rm)`. This gives `P_R`, the pot needed at retirement so that it reaches zero at `E` (with `rm = 0` it is just the sum).

### 7.6 Projection after retirement and depletion age
From the projected pot at retirement, simulate `pot[k+1] = pot[k] * (1 + rm) - w_k`. Depletion age is the first age at which the pot would go below zero; if it never does, report that it lasts to `E`.

### 7.7 Solver for extra contribution
Work in own gross £ per year `x`. `employer(x)` as in 7.2 using `x / B`. Projected pot at retirement `pot_R(x)` is non-decreasing in `x`.
1. If `pot_R(x_current) >= P_R`: status is on track and extra is 0. Still compute the smallest `x*` that meets `P_R` by bisection on `[0, x_current]`, because the chart's required line uses `x*`.
2. Find `x_max`: the largest `x` with `x <= salary` and `x + employer(x) <= 60000` (bisection on feasibility).
3. If `pot_R(x_max) < P_R`: "Not reachable by saving alone".
4. Otherwise bisect on `[x_current, x_max]` for the smallest `x*` with `pot_R(x*) >= P_R` (about 60 iterations).
5. Extra gross a year `= x* - x_current`; extra take-home a month `= 0.8 × (x* - x_current) / 12`; extra reaching the pot also includes any additional employer match, so report the gross figure as `(x* + employer(x*) - x_current - employer(x_current)) / 12` for "reaches your pot".
Handle `rm` at zero or negative without special-casing; the simulation covers it.

### 7.8 Take-home estimate
Used only for "X% of current take-home". Estimate as salary minus income tax minus own contribution take-home cost. National Insurance is not modelled (known simplification: this overstates take-home, so the percentage shown is slightly low; say so in the assumptions panel). If this feels too thin, show only the pounds and drop the percentage.

### 7.9 Result shape (suggested)
```ts
type ScenarioResult = {
  id: 'cautious' | 'central' | 'optimistic';
  nominalGrowth: number; realReturn: number; statePensionAge: number;
  requiredPot: number; projectedPotAtRetirement: number;
  gapAtRetirement: number;            // positive = short, negative = ahead
  status: 'on_track' | 'short' | 'unreachable';
  extraTakeHomeMonthly: number | null; extraIntoPotMonthly: number | null;
  requiredOwnGrossAnnual: number | null;
  depletionAge: number | null;        // null = lasts to plan-end age
  series: { ages: number[]; projected: number[]; required: number[] | null };
  incomeBreakdown: { phase1?: Breakdown; phase2: Breakdown };
};
```
Chart series are yearly samples of the monthly simulation. The slider only re-runs the projected series and status; the required series depends on `x*` and the scenario.

### 7.10 State Pension age lookup
Config data from the gov.uk timetable, keyed by DOB ranges. Current law: DOB up to 5 Apr 1960 is 66. From 6 Apr 1960 to 5 Mar 1961 it rises one month per month of birth cohort (6 Apr to 5 May 1960 is 66 years 1 month, and so on up to 66 years 11 months). 6 Mar 1961 to 5 Apr 1977 is 67. From 6 Apr 1977 to 5 Apr 1978 it phases from 67 years 1 month towards 68. From 6 Apr 1978 it is 68. **Verify this table against gov.uk's State Pension age timetable and checker before finalising**, and use those dates as test fixtures. The cautious scenario adds a shift in months (default 12; see open items).

## 8. Assumptions config

`config/assumptions.2026-27.json`, parsed by the shared Zod schema at server start (fail fast on invalid). Every value carries `source` and `asOf`. Suggested shape:

```json
{
  "version": "2026-27.1",
  "validFrom": "2026-04-06", "validTo": "2027-04-05", "asOf": "2026-12-20",
  "economics": {
    "inflation": 0.02,
    "annualFee": 0.005,
    "defaultPlanEndAge": 95,
    "scenarios": [
      { "id": "cautious",   "nominalGrowth": 0.02, "statePensionAgeShiftMonths": 12 },
      { "id": "central",    "nominalGrowth": 0.05, "statePensionAgeShiftMonths": 0 },
      { "id": "optimistic", "nominalGrowth": 0.08, "statePensionAgeShiftMonths": 0 }
    ]
  },
  "pension": {
    "statePensionWeekly": 241.30, "weeksPerYear": 52,
    "minimumRetirementAge": 57, "maximumRetirementAge": 75,
    "taxFreeFraction": 0.25, "annualAllowance": 60000,
    "lumpSumAllowanceWarnPot": 1073100,
    "reliefRate": 0.20,
    "autoEnrolment": { "lowerLimit": 6240, "upperLimit": 50270, "trigger": 10000 }
  },
  "tax": {
    "personalAllowance": 12570,
    "regions": {
      "rest_of_uk": [ { "upTo": 50270, "rate": 0.20 }, { "upTo": 125140, "rate": 0.40 }, { "upTo": null, "rate": 0.45 } ],
      "scotland": [
        { "upTo": 16537, "rate": 0.19 }, { "upTo": 29526, "rate": 0.20 }, { "upTo": 43662, "rate": 0.21 },
        { "upTo": 75000, "rate": 0.42 }, { "upTo": 125140, "rate": 0.45 }, { "upTo": null, "rate": 0.48 }
      ]
    }
  },
  "statePensionAgeTable": [ /* DOB ranges to years and months, from gov.uk */ ],
  "sources": [ { "key": "statePensionWeekly", "url": "https://www.gov.uk/government/news/over-12-million-pensioners-to-receive-575-state-pension-boost" } ]
}
```

Band `upTo` values are limits on total income (the personal allowance is the 0% band below the first limit). `annualFee: 0.005` is a **placeholder** (open item). Tests must run against a pinned fixture config, not this live file.

## 9. API

- `GET /api/assumptions` returns the validated config (ETag and `Cache-Control` set). 
- `GET /health` returns `{ "status": "ok" }`.
- No endpoint accepts user data. Do not log request bodies or inputs. In production Express serves the built web app and the API from one process; in development Vite proxies `/api`.
- The client validates the response with the shared Zod schema before use. On any failure: blocking error with retry.

## 10. Testing (Vitest)

**Must:**
- Boundary tests: salary at £6,240, £10,000, £12,570, £50,270 and £50,271; retirement age 57; retirement at State Pension age; real return of zero and slightly negative; DOB at State Pension cohort boundaries (for example 5 Apr 1960 and 6 Apr 1960, 5 Apr 1978 and 6 Apr 1978).
- Unit tests: income tax (rest of UK and Scotland, at each band edge), contribution maths (qualifying earnings clamp, match cap), State Pension age lookup, `grossWithdrawalForNet`.
- Hand-checked cases (use these):
  1. £40,000 salary, 5% own contribution, qualifying earnings: base £33,760, own gross £1,688 a year, take-home cost £1,350.40 a year (£112.53 a month).
  2. Net target £30,000, rest of UK, State Pension £12,547.60, phase 2: with 25% tax-free the gross withdrawal is £20,526.96 a year (tax £3,074.56); with everything taxable it is £21,809.90. Derivation: net = 12,552.08 + 0.85W with tax-free cash, 12,552.08 + 0.8W without.
  3. Zero real return: pot £1,000, £100 a month for 10 years gives exactly £13,000; required pot for £500 a month over 20 years is exactly £120,000.
- Self-consistency: after the solver returns `x*`, re-run the projection with it and confirm `pot_R >= P_R` and that `x* - epsilon` fails. Also: higher contribution never lowers the pot; optimistic is at least central, which is at least cautious.

**Should:** component tests for validation messages and sessionStorage restore; scenario list renders each status. **Stretch:** accessibility checks (jest-axe).

Not built, to be listed in the README as next steps: independent spreadsheet or script oracle, differential tests, comparison with MoneyHelper and HMRC calculators, property-based tests, end-to-end tests.

## 11. Accessibility and copy

- Labels tied to every field; errors associated with fields (`aria-describedby`); keyboard operable including the slider.
- Status uses icon plus text. Chart has direct labels and a data table. Respect reduced motion.
- UK English. Currency `£1,234`; monthly figures rounded to the nearest £1 and prefixed "about"; large pots rounded sensibly. Amounts are always "in today's money" where relevant.
- Tone: plain, calm, specific. Example row copy: "Short by about £48,000 at retirement. Save about £85 a month more (£106 reaches your pot). Your money would last to 79."

## 12. Open items (decide, record in README)

| Item | Default to use |
|---|---|
| Cautious scenario State Pension age shift (12 or 24 months) | 12 months |
| Default annual fee | Placeholder 0.5%, flagged as unsourced |
| FCA growth rates (2%, 5%, 8%) and current FCA inflation | Not re-read at source; only the 5% intermediate rate was independently confirmed. Keep the values, note this in the README. |
| State Pension age table | Verify against gov.uk before finalising |
| National Insurance | Not modelled; affects only the take-home percentage |
| Minimum pension age for people turning 55 or 56 before April 2028 | Excluded (minimum 57) |

## 13. Do not

- Do not fetch assumptions or any data from external websites at runtime.
- Do not store user data anywhere on the server, and do not use localStorage.
- Do not round inside the engine; round for display only.
- Do not add features outside this file (annuities, DB pensions, multiple pots, partners, net-pay relief, higher-rate relief, salary sacrifice, National Insurance, student loans, deferral, Monte Carlo).
- Do not show stale results for invalid input or fall back to hardcoded assumptions.
- Do not use closed-form annuity factors that divide by the rate.

## 14. README checklist (write as you go)

1. How to run (clean clone, exact commands). 2. Assumptions (from sections 2 and 7) and the questions we'd have asked My Money Matters: is the target expected after tax; how "on track" should be defined; house growth and inflation assumptions; scheme types and earnings basis (could payroll data supply them); regulatory wording; link to the top-up product; privacy expectations; which edge cases matter most. 3. Decisions and trade-offs: client-side calculation with a config back end (privacy and instant slider versus a thinner back end); three deterministic scenarios versus Monte Carlo; headline percentage input; qualifying-earnings default; real-terms modelling. 4. How we know the numbers are right: what was tested and hand-checked, what was not (oracle, differential tests, external calculators), and the direction each simplification pushes the result (full NI record assumed and same growth after retirement are optimistic; flat real salary and the qualifying-earnings default are cautious). 5. What we'd do next: stretch goals not built, other entry modes, National Insurance and take-home percentage, separate drawdown growth, scheduled assumptions refresh proposing changes for human review, stale-config notice, fuller verification. 6. Time spent. 7. Optional: AI usage.
