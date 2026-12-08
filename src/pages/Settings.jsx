import { useEffect, useRef, useState } from 'react';
import { CircleAlert, Download, Eraser, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAppData } from '../context/AppDataContext.jsx';
import { ENGINE_KIND, ENGINE_VERSION } from '../engine/constants.js';
import { Button } from '../components/common/Button.jsx';
import { Select, Toggle } from '../components/common/Fields.jsx';
import { PageHeader } from '../components/common/ui.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { SettingsRow, SettingsSection } from '../components/settings/SettingsSection.jsx';
import { ProfileForm } from '../components/settings/ProfileForm.jsx';
import { APP_VERSION, exportConfiguration, storageUsageBytes, validateConfiguration } from '../utils/storage.js';
import { formatBytes, formatDateTime, localDateKey } from '../utils/format.js';

const DICT_KEYS = ['forbiddenWords', 'forbiddenPhrases', 'forbiddenSymbols', 'customKeywords', 'allowedWords'];
const HISTORY_LIMITS = [25, 50, 100, 200];
const dictCount = (detection) => DICT_KEYS.reduce((n, k) => n + (detection?.[k]?.length || 0), 0);

const CONFIRMS = {
  rules: {
    title: 'Restore the default rules?',
    message: 'All rules are replaced by the 8 default rules. Rules you added or edited are lost. Check history is not changed.',
    confirmLabel: 'Restore default rules',
  },
  detection: {
    title: 'Restore the default detection settings?',
    message: 'All five dictionaries and the detection parameters are replaced by the defaults. Entries you added or edited are lost.',
    confirmLabel: 'Restore defaults',
  },
  strip: {
    title: 'Remove stored text from history?',
    message: 'The full text of every stored check is deleted. Previews, statuses and findings stay. Highlighting and "Check again" stop working for those checks.',
    confirmLabel: 'Remove text',
  },
  clear: {
    title: 'Clear all local data?',
    message: 'Rules, detection settings, check history and profile are removed from this browser and the defaults are restored. Export the configuration first if you need it. This cannot be undone.',
    confirmLabel: 'Clear all data',
  },
};

function Info({ label, children }) {
  return (
    <div className="px-4 py-3.5 sm:px-5">
      <dt className="text-xs font-medium text-subtle">{label}</dt>
      <dd className="mt-1 text-sm text-ink">{children}</dd>
    </div>
  );
}

export default function Settings() {
  const { rules, detection, history, app, updateApp, resetRules, resetDetection, clearLocalData, importConfiguration, stripHistoryText } = useAppData();
  const toast = useToast();
  const fileRef = useRef(null);
  const [confirm, setConfirm] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [importErrors, setImportErrors] = useState([]);
  const [limitChange, setLimitChange] = useState(null);

  // Measured after the stores have written to LocalStorage, so the figure is current.
  const [usage, setUsage] = useState(() => storageUsageBytes());
  useEffect(() => {
    const t = setTimeout(() => setUsage(storageUsageBytes()), 0);
    return () => clearTimeout(t);
  }, [rules, detection, history, app]);
  const activeRules = rules.filter((r) => r.active !== false).length;
  const storedTexts = history.filter((h) => h.text).length;

  const exportConfig = () => {
    const json = JSON.stringify(exportConfiguration({ rules, detection, app }), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `mcc-config-${localDateKey(new Date())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Configuration exported.');
  };

  const readImport = async (file) => {
    if (!file) return;
    setImportErrors([]);
    if (file.size > 2 * 1024 * 1024) {
      setImportErrors([`"${file.name}" is larger than 2 MB, which is too big for a configuration file.`]);
      return;
    }
    let json;
    try {
      json = JSON.parse(await file.text());
    } catch {
      setImportErrors([`"${file.name}" is not valid JSON.`]);
      return;
    }
    const result = validateConfiguration(json);
    if (!result.ok) {
      setImportErrors(result.errors);
      return;
    }
    setPendingImport({ ...result.data, fileName: file.name, exportedAt: json.exportedAt });
  };

  const runConfirm = () => {
    if (confirm === 'rules') {
      resetRules();
      toast('Default rules restored.');
    } else if (confirm === 'detection') {
      resetDetection();
      toast('Default detection settings restored.');
    } else if (confirm === 'strip') {
      stripHistoryText();
      toast('Stored text removed from history.');
    } else if (confirm === 'clear') {
      clearLocalData();
      sessionStorage.removeItem('mcc:checker-session');
      toast('All local data cleared. Defaults restored.');
    }
    setConfirm(null);
  };

  const changeLimit = (value) => {
    const limit = Number(value);
    if (history.length > limit) setLimitChange(limit);
    else updateApp({ historyLimit: limit });
  };

  return (
    <>
      <PageHeader title="Settings" description="Application information, profile, privacy and configuration. Everything here is stored in this browser only." />

      <div className="space-y-5">
        <SettingsSection id="about" title="Application" description="What runs where. No content is sent to any server or AI service.">
          <dl className="grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-3 [&>div]:bg-surface">
            <Info label="Application">Marketing Compliance Checker v{APP_VERSION}</Info>
            <Info label="Detection engine">
              {ENGINE_KIND} · v{ENGINE_VERSION}
            </Info>
            <Info label="Image and PDF text">Tesseract.js OCR (Indonesian, English) with image enhancement; PDF text layer read with PDF.js. Both run in the browser</Info>
            <Info label="Rules">
              <span className="num">
                {activeRules} active of {rules.length}
              </span>
            </Info>
            <Info label="Dictionary entries">
              <span className="num">{dictCount(detection)}</span> across 5 dictionaries
            </Info>
            <Info label="Browser storage used">
              <span className="num">
                {formatBytes(usage)} · {history.length} {history.length === 1 ? 'check' : 'checks'} stored
              </span>
            </Info>
          </dl>
        </SettingsSection>

        <SettingsSection id="profile" title="Profile" description="Shown in the sidebar and header. Used only in this browser.">
          <ProfileForm
            key={`${app.profileName}|${app.profileUnit}`}
            app={app}
            onSave={(patch) => {
              updateApp(patch);
              toast('Profile saved.');
            }}
          />
        </SettingsSection>

        <SettingsSection id="privacy" title="Privacy and history" description="Marketing drafts can be confidential. Decide how much of them is kept.">
          <div className="divide-y divide-line">
            <SettingsRow
              title="Store full text in history"
              description="When off, a check keeps only a 160-character preview with its findings. Highlighting and Check again need the full text."
            >
              <Toggle
                checked={app.storeFullText !== false}
                onChange={(v) => {
                  updateApp({ storeFullText: v });
                  toast(v ? 'Full text will be stored with new checks.' : 'New checks will keep only a preview.', 'info');
                }}
                label="Store full text in history"
              />
            </SettingsRow>
            <SettingsRow
              title="Remove stored text"
              description={`${storedTexts} of ${history.length} stored checks include their full text.`}
            >
              <Button icon={Eraser} onClick={() => setConfirm('strip')} disabled={!storedTexts}>
                Remove text
              </Button>
            </SettingsRow>
            <SettingsRow title="History limit" htmlFor="history-limit" description="The oldest checks are removed when the limit is reached.">
              <Select id="history-limit" value={app.historyLimit} onChange={(e) => changeLimit(e.target.value)} className="w-40">
                {HISTORY_LIMITS.map((n) => (
                  <option key={n} value={n}>
                    {n} checks
                  </option>
                ))}
              </Select>
            </SettingsRow>
          </div>
        </SettingsSection>

        <SettingsSection id="configuration" title="Configuration" description="Move rules and detection settings between browsers or share them with the team as a JSON file.">
          <div className="divide-y divide-line">
            <SettingsRow title="Export configuration" description="Downloads rules, the five dictionaries, parameters and preferences. Check history is not included.">
              <Button icon={Download} onClick={exportConfig}>
                Export JSON
              </Button>
            </SettingsRow>
            <div>
              <SettingsRow title="Import configuration" description="Replaces the current rules and detection settings with those in an exported file. You confirm before anything changes.">
                <Button icon={Upload} onClick={() => fileRef.current?.click()}>
                  Import JSON
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  aria-label="Choose a configuration file"
                  onChange={(e) => {
                    readImport(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </SettingsRow>
              {importErrors.length > 0 && (
                <div role="alert" className="mx-4 mb-4 rounded-lg border border-issue-line bg-issue-bg px-4 py-3 text-sm sm:mx-5">
                  <p className="flex items-center gap-2 font-semibold text-issue-ink">
                    <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                    The file was not imported
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-10 text-ink">
                    {importErrors.slice(0, 6).map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                    {importErrors.length > 6 && <li>{importErrors.length - 6} more problems</li>}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </SettingsSection>

        <SettingsSection id="reset" title="Reset" description="Each action asks for confirmation first." tone="danger">
          <div className="divide-y divide-line">
            <SettingsRow title="Reset default rules" description="Restore the 8 default compliance rules.">
              <Button icon={RotateCcw} onClick={() => setConfirm('rules')}>
                Reset rules
              </Button>
            </SettingsRow>
            <SettingsRow title="Reset detection settings" description="Restore the default dictionaries and parameters.">
              <Button icon={RotateCcw} onClick={() => setConfirm('detection')}>
                Reset detection
              </Button>
            </SettingsRow>
            <SettingsRow title="Clear local data" description="Remove everything this app stored in the browser, including check history.">
              <Button variant="danger" icon={Trash2} onClick={() => setConfirm('clear')}>
                Clear local data
              </Button>
            </SettingsRow>
          </div>
        </SettingsSection>
      </div>

      <ConfirmDialog open={Boolean(confirm)} onCancel={() => setConfirm(null)} onConfirm={runConfirm} {...(confirm ? CONFIRMS[confirm] : {})} />

      <ConfirmDialog
        open={Boolean(pendingImport)}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          importConfiguration(pendingImport);
          toast(`Configuration imported from ${pendingImport.fileName}.`);
          setPendingImport(null);
        }}
        title="Import this configuration?"
        tone="primary"
        confirmLabel="Replace configuration"
        message={
          pendingImport
            ? `${pendingImport.fileName} contains ${pendingImport.rules.length} rules and ${dictCount(pendingImport.detection)} dictionary entries${
                pendingImport.exportedAt ? `, exported ${formatDateTime(pendingImport.exportedAt)}` : ''
              }. Your current rules and detection settings will be replaced. Check history is not changed.`
            : ''
        }
      />

      <ConfirmDialog
        open={limitChange !== null}
        onCancel={() => setLimitChange(null)}
        onConfirm={() => {
          updateApp({ historyLimit: limitChange });
          toast(`History limit set to ${limitChange}.`);
          setLimitChange(null);
        }}
        title="Lower the history limit?"
        confirmLabel="Remove older checks"
        message={limitChange !== null ? `${history.length - limitChange} of the oldest checks will be removed to fit the new limit of ${limitChange}.` : ''}
      />
    </>
  );
}
