import { RetirementForm } from './components/RetirementForm.tsx';
import { useAssumptions } from './hooks/useAssumptions.ts';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function App() {
  const assumptions = useAssumptions();

  return (
    <main>
      <h1>Retirement calculator</h1>
      <p>
        These figures are illustrations, not financial advice. Nothing you enter here is saved on
        our servers.
      </p>

      {assumptions.status === 'loading' && <p>Loading…</p>}

      {assumptions.status === 'error' && (
        <div role="alert">
          <p>We couldn't load the current assumptions: {assumptions.message}</p>
          <button type="button" onClick={assumptions.retry}>
            Try again
          </button>
        </div>
      )}

      {assumptions.status === 'ready' && (
        <RetirementForm assumptions={assumptions.data} today={todayIso()} />
      )}
    </main>
  );
}

export default App;
