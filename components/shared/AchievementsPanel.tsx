export interface AchievementDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
}

export default function AchievementsPanel({ list, unlocked }: { list: AchievementDef[]; unlocked: string[] }) {
  return (
    <details className="panel ach-panel">
      <summary>
        <h2>
          CONQUISTAS {unlocked.length}/{list.length}
        </h2>
      </summary>
      <ul className="ach-grid">
        {list.map((a) => {
          const got = unlocked.includes(a.id);
          return (
            <li key={a.id} className={got ? "ach got" : "ach"}>
              <span className="ach-icon" aria-hidden>
                {got ? a.icon : "🔒"}
              </span>
              <span>
                <b>{a.title}</b>
                <small>{a.desc}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
