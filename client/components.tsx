import { useText } from './language';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  FileUp,
  LoaderCircle,
  ShieldCheck,
  X,
  Link2,
  Trash2,
  Square,
} from 'lucide-react';
import type { Plan } from '../shared/schema';
import { tableLabel, fieldLabel } from './workflows';
import { api, download, post } from './api';
export function ErrorBox({ message }: { message: string }) {
  const tr = useText();

  const technical = /API_KEY|AI_MODEL|semantic|planJson/.test(message);
  return (
    <div className="error" role="alert">
      <p>
        {technical
          ? tr(
              'تعذرت العملية حالياً. يمكنك إعادة المحاولة أو الاطلاع على التفاصيل.',
              'Something went wrong. Try again or check the details.',
            )
          : message}
      </p>
      {technical && (
        <Disclosure title={tr('تفاصيل المشكلة', 'Error details')}>
          <p>{message}</p>
        </Disclosure>
      )}
    </div>
  );
}
export function Busy({ children }: { children: ReactNode }) {
  return (
    <span className="busy">
      <LoaderCircle size={17} className="spin" />
      {children}
    </span>
  );
}
export function Upload({
  accept,
  onFiles,
  busy = false,
  multiple = false,
  label,
}: {
  accept: string;
  onFiles: (files: File[]) => void;
  busy?: boolean;
  multiple?: boolean;
  label?: string;
}) {
  const tr = useText();

  label ??= tr('اسحب ملفاتك إلى هنا', 'Drop files here');
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false),
    [uploadError, setUploadError] = useState('');
  function choose(files: File[]) {
    if (busy) return;
    setUploadError('');
    if (!multiple && files.length > 1) {
      setUploadError(tr('اختر ملفاً واحداً فقط.', 'Choose just one file.'));
      return;
    }
    const extensions = accept.toLowerCase().split(',');
    if (files.some((f) => !extensions.some((ext) => f.name.toLowerCase().endsWith(ext)))) {
      setUploadError(
        tr(
          'صيغة الملف غير مدعومة. اختر إحدى الصيغ الموضحة.',
          'Unsupported file type. Choose a listed format.',
        ),
      );
      return;
    }
    onFiles(files);
  }
  return (
    <div
      className={'dropzone ' + (over ? 'over' : '')}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        choose([...e.dataTransfer.files]);
      }}
    >
      <div className="upload-symbol">
        <FileUp size={28} />
      </div>
      <h3>{busy ? <Busy>{tr('جارٍ فحص الملفات', 'Checking files')}</Busy> : label}</h3>
      <p>{tr('أو اخترها من جهازك · تعالج الملفات بأمان', 'or browse your device')}</p>
      <button className="secondary" disabled={busy} onClick={() => input.current?.click()}>
        {tr('اختيار الملفات', 'Choose files')}
      </button>
      <input
        ref={input}
        hidden
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          if (e.target.files) choose([...e.target.files]);
          e.target.value = '';
        }}
      />
      {uploadError && <ErrorBox message={uploadError} />}
      <small dir="ltr">{accept.replaceAll(',', ' · ')}</small>
    </div>
  );
}
export function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="disclosure">
      <summary>
        {title}
        <ChevronDown size={17} />
      </summary>
      <div>{children}</div>
    </details>
  );
}
export function PlanEditor({ plan, onChange }: { plan: Plan; onChange: (p: Plan) => void }) {
  const tr = useText();

  const [raw, setRaw] = useState(''),
    [editing, setEditing] = useState(false),
    [error, setError] = useState('');
  return (
    <div className="plan-editor">
      {' '}
      <div className="schema-grid">
        {plan.tables.map((t) => (
          <div className="schema-card" key={t.name}>
            <code>{t.name}</code>
            <label>
              {tr('عدد السجلات', 'Row count')}
              <input
                aria-label={tr('عدد ', 'Count ') + t.name}
                type="number"
                min="0"
                max="10000"
                value={t.count}
                onChange={(e) =>
                  onChange({
                    ...plan,
                    tables: plan.tables.map((x) =>
                      x.name === t.name ? { ...x, count: Number(e.target.value) } : x,
                    ),
                  })
                }
              />
            </label>
            <small>
              {t.fields.length} {tr('حقل ·', 'fields ·')} {t.foreignKeys.length}{' '}
              {tr('علاقات', 'relationships')}
            </small>
            <details>
              <summary>{tr('الحقول والمفاتيح', 'Fields and keys')}</summary>
              <div className="field-list" dir="ltr">
                {t.fields.map((f) => (
                  <div key={f.name}>
                    <code>{f.name}</code>
                    <span>
                      {f.type}
                      {t.primaryKey.includes(f.name) ? ' · PK' : ''}
                      {t.foreignKeys.some((k) => k.columns.includes(f.name)) ? ' · FK' : ''}
                    </span>
                  </div>
                ))}
              </div>
              {t.foreignKeys.map((fk, i) => (
                <p key={i} dir="ltr">
                  <code>
                    {fk.columns.join(',')} → {fk.table}.{fk.references.join(',')}
                  </code>
                </p>
              ))}
            </details>
          </div>
        ))}
      </div>
      <Disclosure
        title={`${tr('الافتراضات والقواعد (', 'Assumptions and rules (')}${plan.assumptions.length + plan.rules.length})`}
      >
        <ul>
          {plan.assumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
        <pre dir="ltr">{JSON.stringify(plan.rules, null, 2)}</pre>
      </Disclosure>
      <Disclosure title={tr('تعديل تقني للخطة (JSON)', 'Edit plan as JSON')}>
        <p>
          {tr(
            'يمكن تحديد values أو semantic للحقول وتعديل القواعد. يتحقق الخادم من الخطة قبل التنفيذ.',
            'Set field values, semantics and rules. The server validates the plan before generation.',
          )}
        </p>
        <button
          className="text-button"
          onClick={() => {
            setRaw(JSON.stringify(plan, null, 2));
            setEditing(true);
          }}
        >
          {tr('فتح محرر JSON', 'Open JSON editor')}
        </button>
        {editing && (
          <>
            <textarea
              className="code-editor"
              dir="ltr"
              aria-label={tr('خطة JSON', 'JSON plan')}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
            <button
              className="secondary"
              onClick={() => {
                try {
                  const p = JSON.parse(raw);
                  if (!p.tables || !Array.isArray(p.tables))
                    throw Error(tr('الخطة تحتاج tables', 'The plan needs tables'));
                  onChange(p);
                  setError('');
                  setEditing(false);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              {tr('تطبيق التعديلات', 'Apply changes')}
            </button>
          </>
        )}
        {error && <ErrorBox message={error} />}
      </Disclosure>
    </div>
  );
}
export function PlanView({
  plan,
  onChange,
  onGenerate,
  busy,
  button,
}: {
  plan: Plan;
  onChange: (p: Plan) => void;
  onGenerate: () => void;
  busy: boolean;
  button?: string;
}) {
  const tr = useText();

  button ??= tr('اعتماد الخطة وتوليد البيانات', 'Approve and generate');
  const rows = plan.tables.reduce((sum, t) => sum + t.count, 0);
  return (
    <section className="glass plan" aria-label={tr('خطة البيانات', 'Data plan')}>
      <div className="section-heading">
        <div>
          <h2>{tr('خطة بياناتك', 'Your data plan')}</h2>
          <p>
            {rows.toLocaleString(tr('ar-SA', 'en-US'))} {tr('سجل في', 'records across')}{' '}
            {plan.tables.length} {tr('جداول مترابطة', 'linked tables')}
          </p>
        </div>
      </div>
      <ul className="plan-summary">
        {plan.tables.slice(0, 6).map((t) => (
          <li key={t.name}>
            <span>{tr(tableLabel(t.name), t.name.replaceAll('_', ' '))}</span>
            <b>{t.count.toLocaleString(tr('ar-SA', 'en-US'))}</b>
          </li>
        ))}
      </ul>
      {plan.tables.length > 6 && (
        <p className="muted">
          {tr('و', 'and')}
          {plan.tables.length - 6} {tr('جداول أخرى ضمن التفاصيل.', 'more tables in details.')}
        </p>
      )}
      <Disclosure title={tr('إعدادات متقدمة', 'Advanced settings')}>
        <fieldset disabled={busy}>
          <PlanEditor plan={plan} onChange={onChange} />
        </fieldset>
      </Disclosure>
      <div className="plan-footer">
        <small>
          <ShieldCheck size={16} />{' '}
          {tr('بيانات اختبارية. نتحقق منها قبل التنزيل.', 'Test data is checked before download.')}
        </small>
        <button className="primary" disabled={busy} onClick={onGenerate}>
          {busy ? <Busy>{tr('جارٍ البدء', 'Starting')}</Busy> : button}
        </button>
      </div>
    </section>
  );
}
export function JobResult({
  jobId,
  onClear,
  onStatus,
  recovery,
}: {
  jobId: string;
  onClear: () => void;
  onStatus?: (status: string) => void;
  recovery?: (job: any) => ReactNode;
}) {
  const tr = useText();

  const [job, setJob] = useState<any>(null),
    [preview, setPreview] = useState<any>(null),
    [validation, setValidation] = useState<any>(null),
    [research, setResearch] = useState<any>(null),
    [error, setError] = useState(''),
    [table, setTable] = useState(''),
    [format, setFormat] = useState('xlsx'),
    [dialect, setDialect] = useState('sqlite'),
    [downloading, setDownloading] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    let timeout: ReturnType<typeof setTimeout>;
    setPreview(null);
    setError('');
    async function poll() {
      try {
        const j = await api('/jobs/' + jobId);
        if (!alive) return;
        setJob(j);
        onStatus?.(j.status);
        if (j.status === 'complete') {
          const [p, v, r] = await Promise.all([
            api('/jobs/' + jobId + '/preview'),
            api('/jobs/' + jobId + '/validation'),
            api('/jobs/' + jobId + '/research'),
          ]);
          if (!alive) return;
          setPreview(p);
          const ordered = [...p.tables].sort(
            (a: any, b: any) =>
              b.count - a.count ||
              Number(!/employees|students|customers/.test(a.name)) -
                Number(!/employees|students|customers/.test(b.name)),
          );
          setTable(
            ordered.find((t: any) =>
              t.before?.some(
                (row: any, i: number) => JSON.stringify(row) !== JSON.stringify(t.rows[i]),
              ),
            )?.name ??
              ordered[0]?.name ??
              '',
          );
          setFormat(
            p.tables.every((t: any) => t.name.length <= 31) &&
              new Set(p.tables.map((t: any) => t.name.toLowerCase())).size === p.tables.length
              ? 'xlsx'
              : 'json',
          );
          setValidation(v);
          setResearch(r);
        } else if (['pending', 'running'].includes(j.status)) timeout = setTimeout(poll, 2000);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    }
    poll();
    return () => {
      alive = false;
      clearTimeout(timeout);
    };
  }, [jobId, retry, onStatus]);
  async function action(fn: () => Promise<any>) {
    try {
      setError('');
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const selected = preview?.tables.find((t: any) => t.name === table);
  return (
    <section className="glass result" data-job-id={jobId}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">{tr('مساحة النتائج', 'Results')}</span>
          <h2>
            {job?.status === 'complete'
              ? tr('بيانات جاهزة. علاقات موثوقة.', 'Data ready. Relationships verified.')
              : (job?.phase ?? tr('جارٍ الاتصال', 'Connecting'))}
          </h2>
        </div>
        {job?.status === 'complete' && (
          <span className="tag success">
            <Check size={15} /> {tr('اجتازت التحقق', 'Verified')}
          </span>
        )}
      </div>
      {error && (
        <>
          <ErrorBox message={error} />
          <button className="secondary" onClick={() => setRetry((x) => x + 1)}>
            {tr('إعادة المحاولة', 'Retry')}
          </button>
        </>
      )}
      {job && ['pending', 'running'].includes(job.status) && (
        <>
          <div className="progress">
            <div style={{ width: job.progress + '%' }} />
          </div>
          <p>
            <Busy>
              {job.phase} · {job.progress}%
            </Busy>
          </p>
          <button
            className="text-button"
            onClick={() =>
              action(async () => {
                const updated = await post('/jobs/' + jobId + '/cancel');
                setJob(updated);
                onStatus?.(updated.status);
              })
            }
          >
            <Square size={14} /> {tr('إلغاء المهمة', 'Cancel job')}
          </button>
        </>
      )}
      {job?.status === 'failed' && (
        <>
          <ErrorBox
            message={
              job.errorCode === 'FINANCIAL_AMBIGUITY'
                ? tr(
                    'نحتاج توضيحاً للمبالغ حتى لا تتغير حسابات مترابطة بشكل غير صحيح.',
                    'Clarify the amounts to preserve related calculations.',
                  )
                : job.errorCode === 'SALARY_PERIOD'
                  ? tr(
                      'هل الرواتب شهرية أم سنوية؟ نحتاج تحديد الفترة قبل المتابعة.',
                      'Are salaries monthly or annual?',
                    )
                  : tr(
                      'لم تكتمل المعالجة. يمكنك تعديل المدخلات والمحاولة مجدداً.',
                      'Processing failed. Edit your input and try again.',
                    )
            }
          />
          {recovery?.(job)}
          <Disclosure title={tr('تفاصيل المشكلة', 'Error details')}>
            <p>{job.error}</p>
          </Disclosure>
          <button className="secondary" onClick={onClear}>
            {tr('العودة وتعديل المدخلات', 'Edit input')}
          </button>
        </>
      )}
      {job?.status === 'cancelled' && (
        <>
          <p>{tr('ألغيت المهمة.', 'Job canceled.')}</p>
          <button className="secondary" onClick={onClear}>
            {tr('العودة', 'Back')}
          </button>
        </>
      )}
      {preview && (
        <>
          {job.kind === 'localization' && (
            <p className="notice">
              {tr(
                'تبقى المعرفات والعلاقات محفوظة. بعض المبالغ تقديرات؛ تميّز التفاصيل بينها وبين الأسعار المرصودة.',
                'IDs and relationships are preserved. See details for estimated and observed prices.',
              )}
            </p>
          )}
          <div className="export-bar">
            <div>
              <strong>{tr('بياناتك جاهزة للتنزيل', 'Ready to download')}</strong>
              <small>
                {tr('يشمل الملف جميع السجلات والجداول.', 'All tables and records are included.')}
              </small>
            </div>
            <Disclosure title={tr('خيارات التنزيل', 'Download options')}>
              {' '}
              <label>
                {tr('الصيغة', 'Format')}
                <select value={format} onChange={(e) => setFormat(e.target.value)}>
                  <option value="json">JSON</option>
                  <option value="csv">CSV + ZIP</option>
                  <option
                    value="xlsx"
                    disabled={
                      preview.tables.some((t: any) => t.name.length > 31) ||
                      new Set(preview.tables.map((t: any) => t.name.toLowerCase())).size !==
                        preview.tables.length
                    }
                  >
                    Excel
                  </option>
                  <option value="sql">{tr('SQL — لقاعدة البيانات', 'SQL for')}</option>
                </select>
              </label>
              {format === 'sql' && (
                <label>
                  {tr('قاعدة البيانات', 'Database')}
                  <select value={dialect} onChange={(e) => setDialect(e.target.value)}>
                    <option value="sqlite">SQLite</option>
                    <option value="postgres">PostgreSQL</option>
                    <option value="mysql">MySQL</option>
                  </select>
                </label>
              )}
            </Disclosure>{' '}
            <button
              className="primary"
              disabled={downloading}
              onClick={() =>
                action(async () => {
                  setDownloading(true);
                  try {
                    await download(jobId, format, dialect);
                  } finally {
                    setDownloading(false);
                  }
                })
              }
            >
              {downloading ? (
                <Busy>{tr('جارٍ التنزيل', 'Downloading')}</Busy>
              ) : (
                <>
                  <ArrowDownToLine size={17} /> {tr('تنزيل', 'Download')}{' '}
                  {format === 'xlsx'
                    ? 'Excel'
                    : format === 'json'
                      ? 'JSON'
                      : format === 'csv'
                        ? 'CSV'
                        : 'SQL'}
                </>
              )}
            </button>
          </div>
          <div className="result-stats">
            <div>
              <strong>{validation.checkedRows.toLocaleString(tr('ar-SA', 'en-US'))}</strong>
              <span>{tr('سجل تم فحصه', 'records checked')}</span>
            </div>
            <div>
              <strong>{preview.tables.length}</strong>
              <span>{tr('جداول', 'tables')}</span>
            </div>
          </div>
          <div className="table-tabs">
            {preview.tables.map((t: any) => (
              <button
                key={t.name}
                className={table === t.name ? 'active' : ''}
                onClick={() => setTable(t.name)}
              >
                <bdi>{tr(tableLabel(t.name), t.name.replaceAll('_', ' '))}</bdi>
                <span>{t.count}</span>
              </button>
            ))}
          </div>
          {selected && (
            <>
              <div className="preview-note">
                {tr('معاينة أول', 'Previewing the first')}{' '}
                {selected.before
                  ? Math.min(3, selected.rows.length)
                  : Math.min(5, selected.rows.length)}{' '}
                {tr('سجلات من', 'records from')} {selected.count}{' '}
                {tr('· جميع السجلات ضمن التنزيل', '· Download includes all rows')}
              </div>
              {selected.before && (
                <section
                  className="before-after"
                  aria-label={tr('مقارنة قبل التوطين وبعده', 'Compare localized data')}
                >
                  <h3>{tr('قبل التوطين وبعده', 'Before and after localization')}</h3>
                  <div className="comparison">
                    <div>
                      <h4>{tr('قبل', 'Before')}</h4>
                      <DataTable rows={selected.before.slice(0, 3)} fields={selected.fields} />
                    </div>
                    <div>
                      <h4>{tr('بعد', 'After')}</h4>
                      <DataTable rows={selected.rows.slice(0, 3)} fields={selected.fields} />
                    </div>
                  </div>
                </section>
              )}
              {selected.before ? (
                <Disclosure title={tr('عرض مزيد من السجلات', 'Show more rows')}>
                  <DataTable rows={selected.rows} fields={selected.fields} />
                </Disclosure>
              ) : (
                <>
                  <DataTable rows={selected.rows.slice(0, 5)} fields={selected.fields} />
                  {selected.rows.length > 5 && (
                    <Disclosure title={tr('عرض مزيد من السجلات', 'Show more rows')}>
                      <DataTable rows={selected.rows} fields={selected.fields} />
                    </Disclosure>
                  )}
                </>
              )}
            </>
          )}
          <Disclosure title={tr('الدقة والمصادر', 'Accuracy and sources')}>
            {' '}
            <Disclosure
              title={`${tr('نتائج التحقق —', 'Validation results —')} ${validation.checks.length} ${tr('فحوصات', 'checks')}`}
            >
              <div className="check-list">
                {validation.checks.map((c: string) => (
                  <span key={c}>
                    <ShieldCheck size={17} />
                    {c}
                  </span>
                ))}
              </div>
              <p>
                {validation.checkedCells.toLocaleString(tr('ar-SA', 'en-US'))}{' '}
                {tr('خلية تم فحصها. لا توجد أخطاء حرجة.', 'cells checked. No critical errors.')}
              </p>
            </Disclosure>
            <Disclosure
              title={`${tr('المصادر:', 'Sources:')} ${research.evidence.filter((e: any) => e.applied).length} ${tr('مطبقة من', 'used out of')} ${research.evidence.length} ${tr('— عرض التفاصيل', '— Details')}`}
            >
              <p className="muted">
                {research.warning ??
                  (research.status === 'not-needed'
                    ? tr('لم تتطلب هذه الخطة بحثاً اقتصادياً.', 'No economic research required.')
                    : '')}
              </p>
              {research.evidence.map((e: any, i: number) => (
                <article className="evidence" key={i}>
                  <a href={e.url} target="_blank" rel="noreferrer">
                    {e.title}
                  </a>
                  <p>{e.finding}</p>
                  <small>
                    {e.field} ·{' '}
                    {e.applied
                      ? tr('مطبق', 'Applied')
                      : tr('للمراجعة؛ غير مطبق', 'For review only')}
                  </small>
                </article>
              ))}
            </Disclosure>
            {preview.transforms && (
              <Disclosure
                title={tr(
                  'التحويلات والافتراضات الاقتصادية',
                  'Economic conversions and assumptions',
                )}
              >
                <ul>
                  {preview.transforms.map((t: any, i: number) => (
                    <li key={i}>
                      <code>
                        {t.table}.{t.field}
                      </code>
                      : {t.method}
                    </li>
                  ))}
                </ul>
                {preview.warnings?.map((w: string) => (
                  <p key={w}>{w}</p>
                ))}
              </Disclosure>
            )}
          </Disclosure>{' '}
          <Disclosure title={tr('تفاصيل الملف والاستيراد', 'File and import details')}>
            <p>
              {tr('وقت المعالجة:', 'Processing time:')} {((job.durationMs ?? 0) / 1000).toFixed(1)}{' '}
              {tr('ثانية · حجم البيانات:', 'seconds · Data size:')}{' '}
              {((job.outputBytes ?? 0) / 1024).toFixed(1)} KB
            </p>
            <p>
              {tr(
                'يحافظ JSON على الجداول والأنواع. يحتوي CSV ZIP على ملف لكل جدول وschema.json للعلاقات. استورد الآباء قبل الأبناء وفق العلاقات. SQL يضيف سجلات إلى مخطط مطابق وفارغ؛ خذ نسخة احتياطية أولاً.',
                'JSON preserves types and tables. CSV ZIP includes a file per table and schema.json. Import parents first. Back up your database before inserting SQL rows into a matching empty schema.',
              )}
            </p>
            <p>
              {tr(
                'تنتهي صلاحية المهمة خلال 24 ساعة افتراضياً. SQL لقاعدة SQLite هو مسار التصدير المختبر آلياً.',
                'Jobs expire after 24 hours by default. SQLite export is tested automatically.',
              )}
            </p>
          </Disclosure>
          <Disclosure title={tr('إدارة النتيجة', 'Manage results')}>
            <button className="secondary" onClick={onClear}>
              {tr('بدء مهمة جديدة', 'New job')}
            </button>
            <button
              className="text-button danger"
              onClick={() =>
                action(async () => {
                  await api('/jobs/' + jobId, { method: 'DELETE' });
                  onClear();
                })
              }
            >
              <Trash2 size={15} /> {tr('حذف هذه البيانات المؤقتة', 'Delete temporary data')}
            </button>
          </Disclosure>
        </>
      )}
    </section>
  );
}
function DataTable({ rows, fields }: { rows: any[]; fields: any[] }) {
  const tr = useText();

  const ref = useRef<HTMLDivElement>(null),
    [overflow, setOverflow] = useState(false);
  const shown = [
    ...fields.filter((f) => !/^id$|_id$/.test(f.name)),
    ...fields.filter((f) => /^id$|_id$/.test(f.name)),
  ];
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const check = () => setOverflow(node.scrollWidth > node.clientWidth + 1);
    const observer = new ResizeObserver(check);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    check();
    return () => observer.disconnect();
  }, [rows, fields]);
  return (
    <>
      {overflow && (
        <small className="scroll-hint">
          {tr(
            'مرّر الجدول أفقياً لرؤية بقية الأعمدة، بما فيها المعرفات.',
            'Scroll sideways to see all columns and IDs.',
          )}
        </small>
      )}
      <div
        className="table-scroll"
        ref={ref}
        dir="ltr"
        tabIndex={overflow ? 0 : undefined}
        aria-label={tr('معاينة البيانات', 'Preview')}
      >
        <table dir="ltr">
          <thead>
            <tr>
              {shown.map((f) => (
                <th scope="col" key={f.name} title={f.name}>
                  {tr(fieldLabel(f.name), f.name.replaceAll('_', ' '))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {shown.map((f) => (
                  <td key={f.name}>
                    {row[f.name] === null ? (
                      <span className="muted">—</span>
                    ) : (
                      <bdi>{String(row[f.name])}</bdi>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function Downloads({ active = true }: { active?: boolean }) {
  const tr = useText();

  const [jobs, setJobs] = useState<any[]>([]),
    [selected, setSelected] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  function refresh() {
    setLoading(true);
    setSelected('');
    setError('');
    api<any[]>('/jobs')
      .then(setJobs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(() => {
    if (active) refresh();
  }, [active]);
  if (selected)
    return (
      <>
        <button className="secondary" onClick={() => setSelected('')}>
          {tr('العودة إلى تنزيلاتي', 'Back to downloads')}
        </button>
        <JobResult key={selected} jobId={selected} onClear={refresh} />
      </>
    );
  return (
    <>
      {error && <ErrorBox message={error} />}
      <section className="glass">
        <div className="section-heading">
          <h2>{tr('نتائجك المؤقتة', 'Job notifications and downloads')}</h2>
          <button className="secondary" disabled={loading} onClick={refresh}>
            {tr('تحديث', 'Refresh')}
          </button>
        </div>
        {loading ? (
          <Busy>{tr('جارٍ استرجاع المهام', 'Loading jobs')}</Busy>
        ) : jobs.length === 0 ? (
          <p className="muted">
            {tr(
              'لا توجد مهام محفوظة لهذا المتصفح. ابدأ بالتوليد أو التوطين لتظهر نتائجك هنا.',
              'No jobs saved in this browser. Generate or localize data to see results here.',
            )}
          </p>
        ) : (
          <div className="schema-grid">
            {jobs.map((j) => (
              <article className="schema-card" key={j.id}>
                <strong>
                  {j.kind === 'localization'
                    ? tr('توطين سعودي', 'Saudi localization')
                    : tr('توليد بيانات', 'Data generation')}
                </strong>
                <p>
                  <small>
                    {j.plan.tables.length} {tr('جداول ·', 'tables ·')}{' '}
                    {new Date(j.created).toLocaleString(tr('ar-SA', 'en-US'))}
                  </small>
                </p>
                <span className="tag">
                  {
                    {
                      complete: tr('جاهزة', 'Ready'),
                      failed: tr('فشلت', 'Failed'),
                      running: tr('قيد التنفيذ', 'Running'),
                      pending: tr('في الانتظار', 'Queued'),
                      cancelled: tr('ملغاة', 'Canceled'),
                    }[j.status as string]
                  }
                </span>
                <p>
                  <small>
                    {tr('تنتهي:', 'Expires:')}{' '}
                    {new Date(j.expires).toLocaleString(tr('ar-SA', 'en-US'))}
                  </small>
                </p>
                <button className="secondary" onClick={() => setSelected(j.id)}>
                  {tr('عرض النتيجة', 'View result')}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
