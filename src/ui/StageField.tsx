import type { Stage } from '../domain/case.ts';

export const STAGE_NAMES: Record<Stage, string> = {
  now: 'Teraz',
  todo: 'Do załatwienia',
  longterm: 'Długoterminowe',
};
export const STAGES: readonly Stage[] = ['now', 'todo', 'longterm'];

type Props = {
  value: Stage;
  onChange: (stage: Stage) => void;
};

export function StageField({ value, onChange }: Props) {
  return (
    <fieldset>
      <legend>Miejsce</legend>
      {STAGES.map((stage) => (
        <label key={stage}>
          <input type="radio" name="stage" checked={value === stage} onChange={() => onChange(stage)} />
          {STAGE_NAMES[stage]}
        </label>
      ))}
    </fieldset>
  );
}
