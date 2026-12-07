import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '../common/Button.jsx';
import { Field, TextInput } from '../common/Fields.jsx';
import { initials } from '../layout/navigation.js';

export function ProfileForm({ app, onSave }) {
  const [name, setName] = useState(app.profileName);
  const [unit, setUnit] = useState(app.profileUnit);
  const [errors, setErrors] = useState({});
  const dirty = name !== app.profileName || unit !== app.profileUnit;

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!name.trim()) next.name = 'Enter a display name.';
    else if (name.trim().length > 60) next.name = 'Use 60 characters or fewer.';
    if (unit.trim().length > 80) next.unit = 'Use 80 characters or fewer.';
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave({ profileName: name.trim(), profileUnit: unit.trim() });
    setName(name.trim());
    setUnit(unit.trim());
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 py-4 sm:px-5 md:flex-row md:items-start">
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy-800 text-base font-semibold text-white"
      >
        {initials(name || app.profileName)}
      </span>
      <div className="grid flex-1 gap-4 sm:grid-cols-2">
        <Field label="Display name" required error={errors.name}>
          {(p) => <TextInput {...p} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
        </Field>
        <Field label="Unit or team" hint="Shown under your name in the sidebar." error={errors.unit}>
          {(p) => <TextInput {...p} value={unit} onChange={(e) => setUnit(e.target.value)} autoComplete="organization-title" />}
        </Field>
      </div>
      <Button type="submit" variant="primary" icon={Save} disabled={!dirty} className="md:mt-7">
        Save profile
      </Button>
    </form>
  );
}
