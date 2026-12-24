import type { Stage } from '../domain/case.ts';

const PLACES: readonly { stage: Stage; name: string }[] = [
  { stage: 'now', name: 'Teraz' },
  { stage: 'todo', name: 'Do załatwienia' },
  { stage: 'longterm', name: 'Długoterminowe' },
];

type Props = {
  value: Stage;
  onChange: (stage: Stage) => void;
};

export function StageField({ value, onChange }: Props) {
  return (
    <fieldset>
      <legend>Miejsce</legend>
      {PLACES.map((item) => (
        <label key={item.stage}>
          <input
            type="radio"
            name="stage"
            checked={value === item.stage}
            onChange={() => onChange(item.stage)}
          />
          {item.name}
        </label>
      ))}
    </fieldset>
  );
}
