import { useGame } from '../game.jsx';

export default function Toasts() {
  const { toasts, dismissToast } = useGame();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <button key={t.id} className={`toast toast-${t.tone}`} onClick={() => dismissToast(t.id)} title="Click to dismiss">
          {t.text}
        </button>
      ))}
    </div>
  );
}
