import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAppData } from '../context/AppDataContext.jsx';
import { PageHeader, Tabs } from '../components/common/ui.jsx';
import { DictionaryManager } from '../components/detection/DictionaryManager.jsx';
import { MatchTester } from '../components/detection/MatchTester.jsx';
import { ParametersPanel } from '../components/detection/ParametersPanel.jsx';
import { DICTIONARIES, PARAMETERS_TAB, usedBy } from '../components/detection/schemas.js';

export default function DetectionSettings() {
  const { detection, rules, saveDictionaryEntry, deleteDictionaryEntry, updateParameters } = useAppData();
  const [params, setParams] = useSearchParams();
  const tabIds = [...DICTIONARIES.map((d) => d.key), PARAMETERS_TAB.key];
  // Local state keeps tab switches instant; the URL mirrors it so a tab can be linked.
  const [tab, setTab] = useState(() => (tabIds.includes(params.get('tab')) ? params.get('tab') : DICTIONARIES[0].key));
  const schema = DICTIONARIES.find((d) => d.key === tab);

  const tabs = [
    ...DICTIONARIES.map((d) => ({ id: d.key, label: d.tab, icon: d.icon, count: (detection[d.key] || []).length })),
    { id: PARAMETERS_TAB.key, label: PARAMETERS_TAB.tab, icon: PARAMETERS_TAB.icon },
  ];

  return (
    <>
      <PageHeader
        title="Detection Settings"
        description="Dictionaries and parameters used by the detection engine. Add words here instead of changing source code; every change is saved in this browser."
      />
      <Tabs
        tabs={tabs}
        value={tab}
        onChange={(id) => {
          setTab(id);
          setParams({ tab: id }, { replace: true });
        }}
        label="Detection settings sections"
        className="mb-4 rounded-xl border border-line bg-surface p-1.5 md:flex-wrap"
      />
      {schema ? (
        <DictionaryManager
          key={schema.key}
          schema={schema}
          entries={detection[schema.key] || []}
          usedByText={usedBy(schema.key, rules)}
          onSave={(entry) => saveDictionaryEntry(schema.key, entry)}
          onDelete={(id) => deleteDictionaryEntry(schema.key, id)}
        >
          {(schema.key === 'forbiddenWords' || schema.key === 'forbiddenPhrases') && <MatchTester dictKey={schema.key} detection={detection} />}
        </DictionaryManager>
      ) : (
        <ParametersPanel parameters={detection.parameters} onChange={updateParameters} />
      )}
    </>
  );
}
