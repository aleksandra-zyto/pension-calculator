# UK retirement calculator
 
A small web app that helps a UK employee see whether they are on track for the retirement income they want, and how much more they would need to save each month if they are not. Built as an engineering take-home for My Money Matters.
 
> Illustration only, not financial advice. Tax and State Pension figures are for the 2026/27 tax year.
 
## Contents
 
1. [How to run](#1-how-to-run)
2. [What it does](#2-what-it-does)
3. [Assumptions and the questions I would have asked](#3-assumptions-and-the-questions-i-would-have-asked)
4. [Modelling assumptions](#4-modelling-assumptions)
5. [Scope and exclusions](#5-scope-and-exclusions)
6. [Decisions and trade-offs](#6-decisions-and-trade-offs)
7. [How I know the numbers are right](#7-how-i-know-the-numbers-are-right)
8. [What I would do next](#8-what-i-would-do-next)
9. [Time spent](#9-time-spent)
10. [How I used AI](#10-how-i-used-ai)
11. [Sources](#11-sources)
 
## 1. How to run
 
These commands work from a clean clone:
 
```bash
npm install
npm run dev     # server and web app together, with the web app proxying /api to the server
npm test        # engine, server and UI tests (vitest workspaces)
npm run build
npm start       # builds the web app, then serves it and the API from one process
```
 
**Requirements:** Node 22.18 LTS or newer. This repo runs TypeScript directly, in the server and both packages, with no build step and no `ts-node`/`tsx`, relying on Node's native TypeScript support, which is on by default from that version. I built and tested against Node v26.15.1.
 
**Ports:** the server listens on port 3001 by default (override with the `PORT` environment variable). In development, Vite's dev server (port 5173) proxies `/api` requests to it. `npm start` serves the built web app and the API from the same process on port 3001, so there is only one URL to open.
 
No environment variables, database or account are needed. Nothing is written outside `node_modules` and the build output.
 
## 2. What it does
 
The user enters eight things: date of birth, where they live (Scotland or the rest of the UK), yearly salary before tax, current pension pot, their own contribution as a percentage of salary, their employer's contribution (including any matching), the age they would like to retire, and the after-tax income they would like in retirement, in today's money.
 
The app returns a range, not a single answer. Three scenarios (cautious, central, optimistic) are shown as a list, each with a status pill (on track, short, or not reachable by saving alone), the gap at retirement in pounds, how much more they would need to contribute to close the gap, and the age their pot would last to. The extra-to-save figure is a take-home pounds-a-month amount ("about £85 a month less in your pay"), with the equivalent gross amount reaching the pot shown alongside it, since basic-rate relief makes the two different. Selecting a row drives a chart of the projected pot against the pot needed, with the gap shaded and a slider to try a different contribution; the slider also shows its own take-home cost.
 
If a scenario would need an unreasonable sacrifice to fix by saving alone (more than half of salary, or take-home pay below a minimum standard of living), the app shows two levers instead of a pounds figure: retiring later, or lowering the target, each with the gap it would close.
 
Everything is shown in today's money, so the numbers can be compared directly with prices the user knows.
 
One thing from the original plan that did not make it into this iteration: showing the target income as "that's X% of your current take-home pay" on the input form, as a sense check. The underlying take-home estimate exists and is used to warn if the target looks higher than take-home pay, but the percentage itself is not displayed. See section 4.
 
## 3. Assumptions and the questions I would have asked
 
These are the clarifying questions that came up while planning, with the assumption I took for each. Where the answer belongs to the business, it is repeated in the next table.
 
| # | Question | Assumption taken |
|---|---|---|
| 1 | Is the income target before or after tax? | After tax, in today's money. The calculator works out the gross withdrawals needed to leave that take-home figure. |
| 2 | Does tax differ by where the user lives? | Yes. The user says whether they live in Scotland or the rest of the UK. Scottish bands apply to wages and pension income. England, Wales and Northern Ireland share one set of bands. |
| 3 | A single answer or a range? | A range of three scenarios, each with its own verdict. |
| 4 | How many inputs are acceptable? | Eight core inputs. Everything else is in collapsed advanced settings. |
| 5 | How do we capture "keeping my current quality of life"? | The user states the after-tax income they would be happy with. A person who knows their own situation (mortgage paid off, children grown, student loan cleared) is better placed to judge this than a fixed replacement rate. The app shows the figure as a share of current take-home pay as a sense check. |
| 6 | Will State Pension age keep rising? | The base case follows current law. The cautious scenario assumes a later age. Nothing is projected beyond law without saying so. |
| 7 | Should the user choose their retirement age? | Yes. Minimum 57, because the normal minimum pension age rises from 55 to 57 on 6 April 2028. Protected pension ages are excluded. |
| 8 | How is inflation handled after retirement? | Everything is in real terms. The target income stays constant in today's money, the pot grows at the real return, and the State Pension and tax bands are held constant in real terms. This is equivalent to withdrawing more cash each year to keep buying power, but simpler and harder to get wrong. |
| 9 | What defines the three scenarios? | Investment growth, plus a later State Pension age in the cautious case. Inflation, fees, salary growth and plan-end age are the same in all three, so each scenario means one thing. |
| 10 | Should growth be the same after retirement? | Yes, to keep this iteration simple. |
| 11 | Should the user enter the amount deducted from pay, or a percentage? | A percentage of salary, the headline figure on payslips and scheme literature. This is the only entry mode in this version. The app does not currently show what the contribution costs in take-home pay in pounds. That, and other entry modes, are future work (section 8). |
| 12 | Are pension percentages taken from gross or net pay? Is salary plus a percentage enough to work it out? | Gross, before tax. But which part of gross depends on the scheme, and salary plus a percentage cannot reveal that. The default is qualifying earnings, with an advanced toggle for full salary. |
| 13 | Is qualifying earnings the more common basis? | Probably, for minimum-style auto-enrolment schemes, but I found no current statistic. It is also the more cautious default for most users. |
| 14 | How does employer matching work? | A fixed employer percentage plus an optional match (ratio, default 1:1, with a cap), on the same earnings basis. The form asks for the cap only if the employer matches. |
| 15 | Which inflation figure, and can it be fetched live? | 2% CPI, the long-run target. Held in a versioned config with a source and date for each value. Not fetched at runtime, so the same inputs always give the same answer. |
| 16 | What is stored where, and where does the maths run? | The calculation runs in the browser. The back end serves and validates the versioned assumptions and stores no user data. Inputs persist in session storage only. |
| 17 | What if the user is already at or past their retirement age? | Rejected with a clear message in this iteration. |
| 18 | Should the 25% tax-free cash be modelled? | Yes. 25% of every withdrawal is treated as tax-free. The lump sum allowance is ignored, with a warning when the projected pot is above about £1.07m. Emergency tax codes are ignored. |
| 19 | Do we need the user's National Insurance record? | No. Everyone is assumed to have the full 35 qualifying years. |
| 20 | How are results presented? | A list with one row per scenario. The rows also select the chart scenario. |
| 21 | Should results update live? | Yes. The maths runs in the browser, so the slider updates instantly. |
| 22 | How much testing is realistic for about three hours? | Boundary tests, unit tests of the small pure functions, a few hand-checked cases and a self-consistency check on the solver. Fuller verification is described in section 8. |
 
### Questions for My Money Matters
 
These need an answer from the business. Until then I use the default shown.
 
| # | Question | Default until answered |
|---|---|---|
| 1 | How should "on track" be defined, and who owns that definition? | On track in a scenario when the projected pot at retirement meets or exceeds the required pot for that scenario. |
| 2 | Is there a house set of growth and inflation assumptions? | Growth 2%, 5% and 8% nominal and 2% CPI, based on the FCA projection structure. |
| 3 | Which scheme types do your employers use (relief at source or net pay; qualifying earnings or full pay)? Could payroll data supply this instead of the user guessing? | Relief at source, basic rate. Qualifying earnings by default. |
| 4 | What regulatory status and wording does the tool need (illustration or advice)? | "Illustration, not financial advice" on the page. |
| 5 | Should results link to the pension top-up product, and under what rules? | No link in this iteration. |
| 6 | What are the data and privacy expectations for inputs? | Inputs stay on the device and are never logged or stored on the server. |
| 7 | Which edge cases matter most: Scottish higher-rate relief, net-pay low earners, protected pension ages? | Excluded and documented (section 5). |
 
## 4. Modelling assumptions
 
### Economic
 
| Item | Assumption |
|---|---|
| Units | Real terms (today's money) throughout. |
| Inflation | 2% CPI in all scenarios. Long-run target; the OBR assumes policy returns CPI to 2%. |
| Growth (nominal) | Cautious 2%, central 5%, optimistic 8%, before and after retirement. |
| Real growth | About 0.0%, 2.9% and 5.9%. Real return = (1 + growth - fee) / (1 + inflation) - 1. |
| Fees | One annual charge, an advanced setting. **The default of 0.5% is a placeholder and not sourced.** |
| Salary | Flat in real terms. No real wage growth. |
| Target income | Constant in real terms for the whole of retirement. |
| Plan-end age | 95 by default, adjustable, the same in all scenarios. |
 
The cautious scenario sits at roughly 0% real growth. It is a deliberate stress case, not a forecast. The central scenario is meant to be the best estimate, so the pessimism lives in the cautious scenario and the other defaults are not all stacked towards caution.
 
### Contributions
 
| Item | Assumption |
|---|---|
| Earnings basis | The percentage applies to qualifying earnings, the band between £6,240 and £50,270, by default. Contribution = % x (min(salary, £50,270) - £6,240), floored at zero. Advanced toggle for full salary. |
| Tax relief | Basic-rate relief at source. £80 paid becomes £100 in the pot, so take-home cost is 80% of the gross contribution. |
| Employer | Fixed percentage (default 3%, the legal minimum) plus an optional match with ratio and cap, on the same earnings basis. |
| Limits | Own plus employer contributions capped by the £60,000 annual allowance. |
| Extra needed | Solved numerically, because the match cap makes the relationship piecewise. |
 
Worked example: a £40,000 salary at 5% on qualifying earnings gives 5% x £33,760 = £1,688 a year into the pot, costing about £1,350 a year (£112.53 a month) in take-home pay. On full salary it would be £2,000 a year, so the toggle matters.
 
### State Pension
 
| Item | Assumption |
|---|---|
| Amount | Full new State Pension, £241.30 a week (£12,547.60 a year) for 2026/27. Constant in real terms. |
| Entitlement | Full 35 qualifying years assumed for everyone. |
| Start | Claimed at State Pension age. No deferral. |
| Age | Current law, worked out from the full date of birth because age cohorts change on the 6th of the month: 67 from April 2028, rising to 68 between 2044 and 2046. The cautious scenario adds a shift (default 12 months, an open item). |
 
### Tax and retirement income
 
| Item | Assumption |
|---|---|
| Personal allowance | £12,570, held constant in real terms. The taper above £100,000 is ignored. |
| Rest of UK | 20% to £50,270, 40% to £125,140, 45% above. |
| Scotland | Starter 19% (£12,571 to £16,537), basic 20% (to £29,526), intermediate 21% (to £43,662), higher 42% (to £75,000), advanced 45% (to £125,140), top 48% above. |
| Future bands | Bands are data keyed by region and tax year, and today's bands are held constant in real terms. A frozen allowance is a real risk, noted below. |
| State Pension tax | The State Pension is taxable and uses almost all of the personal allowance, so nearly every pound drawn from the pot is taxed. |
| Tax-free cash | 25% of every withdrawal is tax-free. |
| Withdrawals | The net target is converted to a gross withdrawal by inverting the tax calculation. |
 
Worked example: with a £30,000 take-home target after State Pension age (rest of UK), the gross withdrawal needed is about £20,527 a year if 25% is tax-free, against about £21,810 if all of it is taxable. Ignoring the tax-free cash would overstate the pot needed by about 6% for everyone.
 
### Which way each simplification pushes the result
 
| Simplification | Likely effect |
|---|---|
| Full National Insurance record assumed | Optimistic. Users with gaps would get a smaller State Pension. |
| Same growth after retirement | Optimistic. Real retirees often move to lower-risk investments. |
| Tax bands constant in real terms | Optimistic if thresholds stay frozen, since more income gets taxed over time. |
| Flat real salary | Cautious. Real wage growth would raise percentage contributions. |
| Target constant in real terms for life | Mildly cautious. UK evidence suggests real spending is roughly flat, rising a little to about 80 and flat or falling after. |
| Qualifying earnings default | Cautious if the scheme uses full pay. Optimistic only if the user selects full pay on a qualifying-earnings scheme. |
| Cautious scenario at about 0% real growth | Deliberately harsh. |
| No deferral, no lump sum cap, no emergency tax | Roughly neutral for typical users. |
| Take-home percentage ignores National Insurance | The estimate is used internally (see section 2); it is slightly low because National Insurance is not modelled, but it is not displayed as a percentage in this iteration, so the effect is not user-visible yet. |
 
### A later addition: when the levers appear
 
One assumption was decided after the rest of this document was drafted, while building the "retire later / lower your target" levers (section 8's stretch goals).
 
| Item | Assumption |
|---|---|
| Levers trigger | Shown for a scenario when the required extra contribution would exceed half of gross salary, or would leave take-home pay below a minimum standard of living. |
| Minimum standard of living | The Joseph Rowntree Foundation's Minimum Income Standard for a single adult, 2026: £31,500 a year, published gross. JRF does not publish a net equivalent, so I converted it to an estimated net figure (about £27,700) using the same income tax engine as the rest of the app. That conversion is my own estimate, not a published JRF number. |

This fires more often than a lower, round-number threshold would have — including cases that look like a modest ask on paper (for example, "save £85 a month more") but would still leave take-home pay under the threshold. Worth knowing before reading the levers as a verdict on what counts as "reasonable".
 
## 5. Scope and exclusions
 
In scope, from the brief: one person with one pension pot, income before and after State Pension age, basic-rate tax relief on the person's own contributions, projections in today's money, and input validation with clear error messages.
 
Excluded, and why:
 
| Excluded | Reason |
|---|---|
| Annuities, defined benefit pensions, multiple pots | The brief scopes one person with one pot. |
| Partner income and household planning | One person only. |
| Higher-rate relief, net-pay arrangements, Scottish higher-rate claims | The brief scopes basic-rate relief on own contributions. |
| Salary sacrifice, National Insurance, student loans in take-home pay | Extra rules and data. |
| State Pension deferral and partial NI records | Assumed full entitlement, claimed at State Pension age. |
| Spending that falls with age | Constant real spending is a reasonable UK default. An option could follow. |
| Probabilistic (Monte Carlo) modelling | Three deterministic scenarios are easier to explain and test in the time available. |
| Care costs, inheritance, annual allowance tapering | Out of scope for an illustrative calculator. |
| Protected pension ages | A small group. Minimum retirement age is 57. |
 
## 6. Decisions and trade-offs
 
**Range, not a single number.** The audience is already worried about money, so a confident single figure would overstate what the data supports. Three deterministic scenarios (the FCA's lower/intermediate/higher structure) are easier to explain, test and verify in the time available than a Monte Carlo probability.
 
**Real terms throughout.** Today's money avoids modelling inflated cash withdrawals and lets the user compare figures with prices they know, at the cost of holding tax bands and the State Pension constant in real terms.
 
**Target income as the user's own number, not a fixed replacement rate.** Spending changes too much between working life and retirement for one ratio to fit everyone. The app reflects the figure back as a share of take-home pay to help the user sanity-check it.
 
**Headline percentage as the only input.** People know their contribution percentage because that's what HR and providers quote; the amount deducted from pay depends on relief at source versus net pay, which users rarely know. The scenario list, slider and levers all show the take-home cost in pounds alongside the percentage; letting the user enter pounds directly instead is still future work (section 8).
 
**Qualifying earnings by default**, not full salary. This is the more cautious, and likelier, basis for minimum-style auto-enrolment schemes — about £312 a year different from full salary at £40,000/5%. The full-salary toggle lives in advanced settings.
 
**Scenario list, not a verdict banner.** States plainly, per scenario, whether the user is on track and by how much, without an arbitrary "close" cut-off, and each row doubles as the chart's scenario selector.
 
**Calculation in the browser, back end serves the assumptions.** This gives an instant slider and keeps financial inputs on the device, at the cost of a thinner back end — whose job becomes validating and serving the versioned config, and later running the scheduled refresh in section 8.
 
**Assumptions as a versioned config, never fetched live.** These figures live in documents, not APIs; a live fetch would add an outage risk and a possible wrong number to a tool for people who are already anxious. Each value carries a source and an "as of" date instead.
 
**Session storage, not local storage**, so inputs survive a refresh but disappear when the tab closes — the better privacy default for financial details.
 
**Simulation, not closed-form formulas.** A closed-form annuity formula divides by the rate and breaks at zero real return, which the cautious scenario sits close to; month-by-month simulation is also easier to check.
 
**Numerical solver for the extra contribution.** The employer match cap makes contribution-to-pot piecewise, but pot value is always non-decreasing in contribution, so a bisection solver is simple and easy to test.
 
**Stack and layout:** TypeScript throughout — React/Vite front end, Node/Express back end, a shared Zod schema, Vitest for tests — as an npm workspaces monorepo (`packages/shared`, `packages/engine`, `apps/server`, `apps/web`, `config/`). All TypeScript runs directly via Node's native type stripping, with no build step, `ts-node` or `tsx` — which is also why the codebase avoids decorators and `enum`, the two things stripping can't handle.
 
## 7. How I know the numbers are right
 
I split this into two questions: does the code do what I specified (verification), and is what I specified true to how UK pensions work (validation). Time mostly went on the first.
 
**Verification:** 264 tests across 35 files, all passing (`npm test`). Covers income tax at every band edge for both regions, contribution maths (qualifying-earnings clamp, match cap/ratio), the State Pension age lookup at its cohort boundaries, `grossWithdrawalForNet`'s bisection, and the salary boundaries at £6,240/£50,270/£50,271. All three hand-checked worked examples from planning are in the suite as expected values (£1,688 gross/£112.53 take-home at 5% on £40k; £20,526.96 vs £21,809.90 gross withdrawal for a £30k net target with/without tax-free cash; the exact £13,000/£120,000 zero-growth cases). The solver has self-consistency checks (`x*` meets the required pot, `x* - 1p` doesn't; higher contribution never lowers the pot; optimistic ≥ central ≥ cautious). Tests run against a pinned fixture config, with one deliberate exception: `statePensionAge.test.ts` and `assumptionsLoader.test.ts` also check the real `config/assumptions.2026-27.json` directly, so a bad live edit would still be caught.
 
One caveat: the worked examples came from the same AI-assisted planning session as the code, not an independent source, so a shared misunderstanding wouldn't be caught by any of this.
 
**Not done, for lack of time:** an independent oracle, differential testing, comparison against MoneyHelper/HMRC calculators, property-based testing, and end-to-end/UI tests.
 
**Weak points in what I checked against:** the State Pension age table was verified against gov.uk directly during implementation (two web searches plus a fetch of `gov.uk/state-pension-age`); the growth and inflation rates were not (only the FCA's 5% intermediate rate was independently confirmed — I couldn't read the live FCA handbook); and the 0.5% default fee is an unsourced placeholder.
 
## 8. What I would do next
 
**Stretch goals:** both levers (retire later / lower target) and the employer match nudge are built. The chart data table and automated accessibility checks (F10) are not — a deliberate stop once the other two were working end to end, given the time box.
 
**Next steps:** a real verification pass (independent oracle, differential tests, MoneyHelper/HMRC comparison, property-based and end-to-end tests); letting the user enter an amount in pounds instead of a percentage; National Insurance, so take-home pay is accurate; a separate drawdown growth rate; a State Pension/NI-years override for gaps in the record; spending that declines with age; optional probabilistic projections; a stale-config notice; and a scheduled assumptions refresh that *proposes* rather than auto-publishes config changes, since these figures have no clean API and a bad scrape would flow straight into users' results.
 
**Open items:** the cautious scenario's State Pension age shift (12 months, vs. maybe 24); the 0.5% fee (unsourced placeholder); the FCA growth/inflation rates (not re-read at source); National Insurance (not modelled); and the minimum pension age for people turning 55/56 before April 2028 (excluded, floor stays at 57).
 
## 9. Time spent
 
Roughly 3 hours 30 minutes in total. These are estimates from memory, not tracked time.
 
| Stage | Approximate time |
|---|---|
| Planning session (domain, scenarios, assumptions, scope, handover brief) | about 40 minutes |
| Implementation (config and server, engine, UI, tests) | about 2 hours 30 minutes |
| README | about 20 minutes |
 
## 10. How I used AI
 
I used Claude in two stages.
 
**1. Planning (about 40 minutes, Claude chat).** I did not know much about pension maths, so I used a planning session with no code to learn the domain and make the product decisions. Claude explained the concepts, checked current UK figures against public sources, and proposed options. I made the calls. At the end it produced two documents: the assumptions and questions write-up that this README is built from, and a handover file, `CLAUDE.md`, describing the features, priorities, calculation model, config shape, stack and tests.
 
**2. Implementation (about 2 hours 30 minutes, Claude Code).** I gave Claude Code the `CLAUDE.md` from the planning session and worked through it feature by feature, in the priority order it sets out. I have the Superpowers plugin installed, which puts Claude Code into a strict test-driven loop: for every engine function and most UI behaviour, it writes a failing test first, shows me the failure, then writes the minimal code to pass it, before refactoring and moving to the next piece.
 
Both sessions are attached in the repo as transcripts: [`Planning session transcript.md`](./Planning%20session%20transcript.md) and [`implementation.txt`](./implementation.txt). The planning one is the more informative read of the two.
 
## 11. Sources
 
Figures were checked against these pages during planning. Most rates change each April, so re-check against the originals before relying on them.
 
| Topic | Source |
|---|---|
| State Pension rates 2026/27 | https://www.gov.uk/government/news/over-12-million-pensioners-to-receive-575-state-pension-boost |
| State Pension age timetable | https://www.gov.uk/state-pension-age |
| Normal minimum pension age | https://www.gov.uk/government/publications/increasing-normal-minimum-pension-age |
| Scottish income tax 2026/27 | https://www.gov.scot/publications/scottish-income-tax-rates-and-bands/pages/rates-and-bands-2026-to-2027/ |
| Auto-enrolment contributions | https://www.litrg.org.uk/pensions/paying-pensions/pensions-auto-enrolment-workplace-pensions/pensions-auto-enrolment-contributions |
| Auto-enrolment thresholds 2026/27 | https://www.thepensionsregulator.gov.uk/employers/new-employers/im-an-employer-who-has-to-provide-a-pension/declare-your-compliance/ongoing-duties-for-employers/earnings-thresholds |
| Relief at source and net pay | https://www.litrg.org.uk/pensions/paying-pensions/tax-relief-pension-contributions/how-tax-relief-given-pension |
| Annual allowance | https://www.litrg.org.uk/pensions/paying-pensions/tax-relief-pension-contributions/pension-contributions-tax-relief-limits |
| Tax-free cash and lump sum allowance | https://www.hl.co.uk/retirement/preparing/tax-matters/tax-free-cash |
| FCA projection rules (not re-read at source) | https://handbook.fca.org.uk/handbook/COBS/13/Annex2.html |
| Inflation outlook (OBR, October 2026) | https://obr.uk/efo/economic-and-fiscal-outlook-october-2026/ |
| Retirement spending in the UK (IFS) | https://ifs.org.uk/publications/16055 |
| Employer matching | https://www.royallondon.com/guides-tools/planning-ahead/retirement-planning/pension-contribution-matching/ |
| Minimum Income Standard 2026 (JRF), used for the levers trigger | https://www.jrf.org.uk/income-savings-and-debt/a-minimum-income-standard-for-the-united-kingdom-in-2026 |
 