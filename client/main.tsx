import { useText, LanguageProvider, LanguageSwitch } from './language';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Github,
  ArrowUpLeft,
  ArrowUp,
  ArrowLeft,
  Braces,
  Database,
  Globe2,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Zap,
  Menu,
  X,
  Layers,
  Check,
  ChevronLeft,
  History,
} from 'lucide-react';
import { periodUnit } from '../shared/semantics';
import { quickDefaults, missingValues, withFieldValues, tableLabel } from './workflows';
import type { Plan } from '../shared/schema';
import { api, post } from './api';
import {
  Busy,
  Disclosure,
  ErrorBox,
  JobResult,
  PlanView,
  PlanEditor,
  Upload,
  Downloads,
} from './components';
import './style.css';
import './theme.css';
import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/800.css';
import '@fontsource/tajawal/700.css';
type Service = 'home' | 'chat' | 'quick' | 'localize' | 'downloads';
function useServices() {
  const tr = useText();
  return [
    {
      key: 'chat' as Service,
      n: '01',
      icon: MessageSquare,
      title: tr('التوليد بالمحادثة', 'AI chat'),
      en: 'AI CONVERSATION',
      description: tr(
        'صف فكرتك. ودع رصد يحوّلها إلى جداول مترابطة، وبيانات تفهم سياق مشروعك.',
        'Describe your project and RASD will suggest a set of connected tables.',
      ),
      tag: tr('من الفكرة إلى البيانات', 'Plan with AI'),
    },
    {
      key: 'quick' as Service,
      n: '02',
      icon: Zap,
      title: tr('التوليد السريع', 'Quick generation'),
      en: 'SCHEMA TO DATA',
      description: tr(
        'اختر قالبًا جاهزًا أو ارفع مخططك لتوليد بيانات مترابطة.',
        'Start with a template or upload a database schema.',
      ),
      tag: tr('متوافق مع مخططك', 'Use your schema'),
    },
    {
      key: 'localize' as Service,
      n: '03',
      icon: Globe2,
      title: tr('التوطين السعودي', 'Saudi localization'),
      en: 'MADE FOR SAUDI',
      description: tr(
        'امنح بياناتك سياقاً سعودياً. أسماء، مدن، وقيم اقتصادية مع حفظ العلاقات.',
        'Adapt names, cities and economic values while keeping table relationships intact.',
      ),
      tag: tr('سياق محلي، دقة أعلى', 'Local data'),
    },
  ];
}
function serviceFromHash(): Service {
  const value = window.location.hash.slice(1);
  return ['chat', 'quick', 'localize', 'downloads'].includes(value) ? (value as Service) : 'home';
}
function App() {
  const tr = useText();
  const services = useServices();
  const [page, setPage] = useState<Service>(serviceFromHash),
    [menu, setMenu] = useState(false),
    [health, setHealth] = useState<any>(null),
    [visited, setVisited] = useState<Service[]>(() =>
      Array.from(new Set<Service>(['home', serviceFromHash()])),
    );
  useEffect(() => {
    api('/health')
      .then(setHealth)
      .catch(() => {});
  }, []);
  useEffect(() => {
    const changed = () => {
      const s = serviceFromHash();
      setPage(s);
      setVisited((v) => (v.includes(s) ? v : [...v, s]));
      setMenu(false);
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  function navigate(s: Service) {
    if (window.location.hash !== '#' + s) window.history.pushState(null, '', '#' + s);
    setVisited((v) => (v.includes(s) ? v : [...v, s]));
    setPage(s);
    setMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  return (
    <div className="app">
      <header className="site-header">
        <div className="identity">
          <button className="word" lang="en" onClick={() => navigate('home')}>
            RASD
          </button>
          <LanguageSwitch />
        </div>
        <nav id="main-nav" className={menu ? 'open' : ''}>
          <button className={page === 'home' ? 'selected' : ''} onClick={() => navigate('home')}>
            {tr('الرئيسية', 'Home')}
          </button>
          {services.map((s) => (
            <button
              key={s.key}
              aria-current={page === s.key ? 'page' : undefined}
              className={page === s.key ? 'selected' : ''}
              onClick={() => navigate(s.key)}
            >
              {s.title}
            </button>
          ))}
          <button
            className={page === 'downloads' ? 'selected' : ''}
            onClick={() => navigate('downloads')}
          >
            {tr('تنزيلاتي', 'Downloads')}
          </button>
        </nav>
        <div className="header-end">
          <span className="origin">
            <span>{tr('صنع في السعودية', 'Made in Saudi Arabia')}</span>
            <svg aria-hidden="true" viewBox="0 0 40 44" fill="currentColor">
              <path d="M18 40Q21 27 19 15H21Q21 29 24 40Z" />
              <path d="M20 15Q16 6 6 9Q13 1 20 10Q25 0 35 8Q26 6 20 15M20 15Q10 7 1 20Q10 15 20 15Q31 14 39 20Q33 7 20 15M20 14Q8 14 8 29Q13 20 20 14Q27 20 32 29Q32 14 20 14M20 12Q15 6 20 1Q25 6 20 12" />
            </svg>
          </span>
          <button
            className="menu-button"
            aria-label={tr('القائمة', 'Menu')}
            aria-controls="main-nav"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div hidden={page !== 'home'}>
        <Home onNavigate={navigate} />
      </div>
      <main className="workspace" hidden={page === 'home'}>
        <div className="workspace-heading">
          <h1>{services.find((s) => s.key === page)?.title ?? tr('تنزيلاتي', 'Downloads')}</h1>
          <p>
            {page === 'chat'
              ? tr(
                  'حوار بسيط. خطة واضحة. بيانات مترابطة بعد اعتمادك.',
                  'Describe your data and review the plan before generating rows.',
                )
              : page === 'quick'
                ? tr(
                    'اختر قالبًا جاهزًا أو ارفع مخططك، وسنتولى التوليد والتحقق.',
                    'Choose a template or upload a schema to generate and validate your data.',
                  )
                : page === 'downloads'
                  ? tr(
                      'استرجع مهام هذا المتصفح، وافحص النتائج أو نزّلها قبل انتهاء صلاحيتها.',
                      'Review recent jobs and download results before they expire.',
                    )
                  : tr(
                      'ارفع بياناتك. نتولى التحليل والبحث والتوطين، مع حفظ العلاقات.',
                      'Upload your data to adapt it for Saudi Arabia while preserving relationships.',
                    )}
          </p>
        </div>
        {visited.includes('chat') && (
          <section hidden={page !== 'chat'} data-workspace="chat">
            <Chat configured={health?.aiConfigured} />
          </section>
        )}
        {visited.includes('quick') && (
          <section hidden={page !== 'quick'} data-workspace="quick">
            <Quick />
          </section>
        )}
        {visited.includes('localize') && (
          <section hidden={page !== 'localize'} data-workspace="localize">
            <Localization />
          </section>
        )}
        {visited.includes('downloads') && (
          <section hidden={page !== 'downloads'} data-workspace="downloads">
            <Downloads active={page === 'downloads'} />
          </section>
        )}
      </main>
      <footer>
        <div className="footer-brand">
          RASD <span>{tr('بيانات تفهم مشروعك.', 'Test data for your project.')}</span>
        </div>
        <div className="credits" dir="ltr">
          <span>
            <Github aria-hidden="true" size={17} /> Made by
          </span>
          {['mohamed-alghazi', 'mirroredmohammed', 'aysaama'].map((user) => (
            <a
              key={user}
              href={'https://github.com/' + user}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{user}
            </a>
          ))}
        </div>
        <small>RASD © {new Date().getFullYear()}</small>
      </footer>
    </div>
  );
}
function Home({ onNavigate }: { onNavigate: (s: Service) => void }) {
  const tr = useText();
  const services = useServices();
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <h1>{tr('بيانات اختبار أفضل.', 'Better test data.')}</h1>
          <p>
            {tr(
              'ولّد بيانات مترابطة تحاكي السوق السعودي لاختبار تطبيقك.',
              'Generate realistic, connected data for the Saudi market.',
            )}
          </p>
          <div className="hero-actions">
            <button className="primary large" onClick={() => onNavigate('quick')}>
              {tr('ابدأ التوليد', 'Generate data')}
            </button>
            <button className="secondary large" onClick={() => onNavigate('chat')}>
              {tr('ابدأ بالمحادثة', 'Start a chat')}
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="horizon" />
      </section>
      <section className="service-section">
        <div className="service-cards">
          {services.map((s) => (
            <button
              className={'service-card service-' + s.key}
              key={s.key}
              onClick={() => onNavigate(s.key)}
            >
              <div className="card-top">
                <span className="card-number">{s.n}</span>
                <ArrowUpLeft size={19} />
              </div>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
function ValueQuestion({ plan, onResolve }: { plan: Plan; onResolve: (p: Plan) => void }) {
  const tr = useText();

  const missing = missingValues(plan)[0];
  const [value, setValue] = useState(''),
    [error, setError] = useState('');
  if (!missing) return null;
  return (
    <section className="glass clarification">
      <h2>{tr('توضيح واحد لنكمل', 'One more detail')}</h2>
      <p>
        {tr('ما القيم المناسبة للحقل', 'Which values can appear in')}{' '}
        <bdi>{missing.field.name}</bdi> {tr('في', 'in')}{' '}
        {tr(tableLabel(missing.table), missing.table.replaceAll('_', ' '))}
        {tr('؟', '?')}
      </p>
      <p className="muted">
        {tr(
          'لم نتمكن من معرفة معناه بأمان. اكتب أمثلة مفصولة بفاصلة.',
          'Enter examples separated by commas.',
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            onResolve(withFieldValues(plan, missing.table, missing.field.name, value));
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <label>
          {tr('القيم الممكنة', 'Possible values')}
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={tr('مثال: نشط، قيد المراجعة', 'Example: active, pending')}
            required
          />
        </label>
        {error && <ErrorBox message={error} />}
        <button className="primary">{tr('متابعة التوليد', 'Continue')}</button>
      </form>
    </section>
  );
}
function Quick() {
  const tr = useText();

  const [plan, setPlan] = useState<Plan | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [job, setJob] = useState(''),
    [name, setName] = useState(''),
    [status, setStatus] = useState(''),
    [count, setCount] = useState(20),
    [template, setTemplate] = useState<'employees' | 'commerce' | 'university'>('employees'),
    [templateCount, setTemplateCount] = useState(100),
    [fromTemplate, setFromTemplate] = useState(false);
  const templates = {
    employees: {
      title: tr('الموظفون', 'Employees'),
      detail: tr('شركات وأقسام وموظفون ومشاريع', 'Companies, departments, employees and projects'),
      countLabel: tr('عدد الموظفين', 'Employee count'),
    },
    commerce: {
      title: tr('التجارة', 'Commerce'),
      detail: tr('منتجات وعملاء وطلبات ومدفوعات', 'Products, customers, orders and payments'),
      countLabel: tr('عدد العملاء والطلبات (لكل جدول)', 'Customers and orders per table'),
    },
    university: {
      title: tr('الجامعات', 'Universities'),
      detail: tr('جامعات وكليات وأقسام وطلاب', 'Universities, faculties, departments and students'),
      countLabel: tr('عدد الطلاب', 'Student count'),
    },
  };
  async function loadTemplate() {
    if (busy) return;
    if (!Number.isInteger(templateCount) || templateCount < 1 || templateCount > 1000) {
      setError(tr('اختر عددًا صحيحًا من 1 إلى 1000.', 'Enter a whole number from 1 to 1000.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { plan: draft } = await post<{ plan: Plan }>('/plans/template', {
        domain: template,
        count: templateCount,
      });
      setPlan(draft);
      setName(tr('قالب ', 'Template ') + templates[template].title);
      setFromTemplate(true);
      setCount(templateCount);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const working = busy || ['pending', 'running'].includes(status);
  async function generate(p: Plan) {
    setBusy(true);
    setError('');
    try {
      const j = await post('/jobs/generate', p);
      setStatus('pending');
      setJob(j.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(files: File[]) {
    if (!files.length) return;
    if (
      files.length !== 1 ||
      files[0].size > (/\.zip$/i.test(files[0].name) ? 20 : 4) * 1024 * 1024
    ) {
      setError(
        tr(
          'اختر ملف مخطط واحداً حتى 4 MiB أو ملف ZIP حتى 20 MiB.',
          'Choose one schema up to 4 MiB or one ZIP up to 20 MiB.',
        ),
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      files.forEach((f) => form.append('file', f));
      const p = quickDefaults(await api<Plan>('/schema/inspect', { method: 'POST', body: form }));
      setPlan(p);
      setName(files[0].name);
      setFromTemplate(false);
      if (!missingValues(p).length) await generate(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setJob('');
    setPlan(null);
    setStatus('');
    setError('');
    setName('');
    setFromTemplate(false);
  }
  function clear() {
    if (status === 'complete') reset();
    else {
      setJob('');
      setStatus('');
    }
  }
  const missing = plan ? missingValues(plan)[0] : null;
  return (
    <>
      {error && <ErrorBox message={error} />}
      {!plan ? (
        <>
          <section className="glass template-picker">
            <div className="template-heading">
              <div>
                <h2>{tr('ابدأ بقالب جاهز', 'Start with a template')}</h2>
                <p>
                  {tr('توليد محلي بدون ملف أو مفتاح ذكاء اصطناعي.', 'No file or API key required.')}
                </p>
              </div>
              <Database size={25} aria-hidden="true" />
            </div>
            <div
              className="template-options"
              role="group"
              aria-label={tr('قوالب البيانات', 'Data templates')}
            >
              {(Object.keys(templates) as (keyof typeof templates)[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className="template-option"
                  aria-pressed={template === key}
                  disabled={busy}
                  onClick={() => setTemplate(key)}
                >
                  <strong>{templates[key].title}</strong>
                  <span>{templates[key].detail}</span>
                </button>
              ))}
            </div>
            <div className="template-controls">
              <label>
                {templates[template].countLabel}
                <input
                  type="number"
                  min="1"
                  max="1000"
                  step="1"
                  value={templateCount}
                  disabled={busy}
                  onChange={(e) => setTemplateCount(Number(e.target.value))}
                />
              </label>
              <button className="primary" disabled={busy} onClick={loadTemplate}>
                {busy ? (
                  <Busy>{tr('جارٍ التحضير', 'Preparing')}</Busy>
                ) : (
                  tr('عرض خطة القالب', 'Preview plan')
                )}{' '}
                <ArrowLeft size={16} />
              </button>
            </div>
          </section>
          <section className="glass">
            <Upload
              accept=".sql,.prisma,.sqlite,.db,.zip"
              onFiles={upload}
              busy={busy}
              label={tr('ارفع مخططك أو ملف المشروع', 'Upload a schema or project')}
            />
            <p className="upload-limits">
              {tr(
                'SQL وPrisma وSQLite حتى 4 MiB · ZIP حتى 20 MiB',
                'SQL, Prisma or SQLite up to 4 MiB · ZIP up to 20 MiB',
              )}
            </p>
            <Disclosure title={tr('الصيغ والحدود', 'Formats and limits')}>
              <p>
                {tr(
                  'ندعم مجموعة من أوامر إنشاء الجداول والمفاتيح والعلاقات؛ الصيغ غير المدعومة تظهر برسالة واضحة. حتى 50 جدولاً و20000 سجل و250000 خلية إجمالاً.',
                  'Supports common table, key and relationship definitions. Limits are 50 tables, 20,000 records and 250,000 cells.',
                )}
              </p>
            </Disclosure>
          </section>
        </>
      ) : (
        <>
          <div className="file-pill">
            <Braces size={17} />
            <bdi>{name}</bdi>
            <button className="text-button" disabled={working} onClick={reset}>
              {fromTemplate
                ? tr('اختيار قالب آخر', 'Change template')
                : tr('رفع ملف آخر', 'Upload another file')}
            </button>
          </div>
          {!job && missing && (
            <ValueQuestion
              key={missing.table + '.' + missing.field.name}
              plan={plan}
              onResolve={(p) => {
                setPlan(p);
                if (!missingValues(p).length) void generate(p);
              }}
            />
          )}
          {!job && !missing && fromTemplate && (
            <PlanView
              plan={plan}
              onChange={setPlan}
              busy={working}
              onGenerate={() => generate(plan)}
            />
          )}
          {!job && !missing && !fromTemplate && (
            <section className="glass">
              <p>
                {tr('مخططك جاهز:', 'Schema ready:')} {plan.tables.length}{' '}
                {tr(
                  'جداول. سننشئ البيانات ونتحقق منها تلقائياً.',
                  'tables. Records will be generated and checked automatically.',
                )}
              </p>
              <button className="primary" disabled={working} onClick={() => generate(plan)}>
                {busy ? (
                  <Busy>{tr('جارٍ البدء', 'Starting')}</Busy>
                ) : (
                  tr('إعادة التوليد', 'Regenerate')
                )}
              </button>
            </section>
          )}
          {job && <JobResult key={job} jobId={job} onClear={clear} onStatus={setStatus} />}
          {!missing && (!fromTemplate || !!job) && (
            <Disclosure title={tr('إعدادات متقدمة', 'Advanced settings')}>
              <fieldset disabled={working}>
                <label>
                  {tr('العدد الافتراضي للسجلات', 'Default row count')}
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    value={count}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      setCount(n);
                      setPlan(
                        quickDefaults({
                          ...plan,
                          tables: plan.tables.map((t) => ({ ...t, count: n })),
                        }),
                      );
                    }}
                  />
                </label>
                <p className="muted">
                  {tr(
                    'نحافظ على أعداد مناسبة للجداول المرتبطة والشروط الفريدة. يمكنك تعديل كل جدول عند الحاجة.',
                    'Counts respect relationships and unique fields. Adjust each table as needed.',
                  )}
                </p>
                <PlanEditor plan={plan} onChange={setPlan} />
                <button className="primary" disabled={working} onClick={() => generate(plan)}>
                  {tr('تطبيق التعديلات وإعادة التوليد', 'Apply and regenerate')}
                </button>
              </fieldset>
            </Disclosure>
          )}
        </>
      )}
    </>
  );
}
function Localization() {
  const tr = useText();

  const [payload, setPayload] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [job, setJob] = useState(''),
    [status, setStatus] = useState(''),
    [economic, setEconomic] = useState('estimate'),
    [rate, setRate] = useState(''),
    [appliedMode, setAppliedMode] = useState('estimate'),
    [appliedRate, setAppliedRate] = useState('');
  const working = busy || ['pending', 'running'].includes(status);
  async function start(data: any, mode = economic) {
    setBusy(true);
    setError('');
    try {
      const j = await post('/jobs/localize', {
        ...data,
        options: {
          economic: mode,
          ...(rate && mode !== 'preserve' ? { currencyRate: Number(rate) } : {}),
        },
      });
      setAppliedMode(mode);
      setAppliedRate(mode === 'preserve' ? '' : rate);
      setStatus('pending');
      setJob(j.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(files: File[]) {
    if (!files.length) return;
    if (files.length > 10 || files.reduce((n, f) => n + f.size, 0) > 10 * 1024 * 1024) {
      setError(
        tr(
          'يمكن رفع 10 ملفات كحد أقصى وبحجم إجمالي حتى 10 MiB.',
          'Upload up to 10 files totaling 10 MiB.',
        ),
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      files.forEach((f) => form.append('files', f));
      const result = await api('/localization/inspect', { method: 'POST', body: form });
      const p = { data: result.data, plan: result.plan };
      setPayload(p);
      await start(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setJob('');
    setPayload(null);
    setStatus('');
    setError('');
  }
  function recovery(j: any) {
    if (j.errorCode === 'FINANCIAL_AMBIGUITY')
      return (
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            setEconomic('preserve');
            void start(payload, 'preserve');
          }}
        >
          {tr('الحفاظ على المبالغ والمتابعة', 'Keep amounts and continue')}
        </button>
      );
    if (j.errorCode === 'SALARY_PERIOD')
      return (
        <div className="clarification">
          {payload.plan.tables.every((t: any) =>
            t.fields.every((f: any) => f.name !== 'salary_period' || f.type === 'string'),
          ) &&
            ['month', 'year'].map((period) => (
              <button
                className="secondary"
                key={period}
                disabled={busy}
                onClick={() => {
                  const p = structuredClone(payload);
                  for (const rows of Object.values(p.data) as any[])
                    for (const row of rows)
                      if ('salary_period' in row && periodUnit(row.salary_period) === 'unknown')
                        row.salary_period = period;
                  setPayload(p);
                  void start(p);
                }}
              >
                {period === 'month'
                  ? tr('الرواتب شهرية', 'Monthly salaries')
                  : tr('الرواتب سنوية', 'Annual salaries')}
              </button>
            ))}
          <button
            className="primary"
            disabled={busy}
            onClick={() => {
              setEconomic('preserve');
              void start(payload, 'preserve');
            }}
          >
            {tr('الحفاظ على المبالغ والمتابعة', 'Keep amounts and continue')}
          </button>
        </div>
      );
    return null;
  }
  return (
    <>
      {error && <ErrorBox message={error} />}
      {!job && (
        <section className="glass">
          <Upload
            accept=".csv,.json,.xlsx,.zip"
            multiple
            onFiles={upload}
            busy={busy}
            label={tr('ارفع بياناتك الأجنبية', 'Upload your data')}
          />
          <p className="upload-limits">
            {tr(
              'CSV وExcel وJSON وZIP · حتى 10 ملفات و10 MiB إجمالاً',
              'CSV, Excel, JSON or ZIP · 10 files and 10 MiB total',
            )}
          </p>
          <p className="muted">
            {tr(
              'نحلل البيانات ونبحث عن المعلومات المناسبة ونراجع النتائج تلقائياً. تبقى ملفاتك الأصلية كما هي.',
              'RASD analyzes and checks a copy. Original files stay unchanged.',
            )}
          </p>
          {payload && (
            <button className="primary" disabled={working} onClick={() => start(payload)}>
              {tr('إعادة المحاولة', 'Retry')}
            </button>
          )}
        </section>
      )}
      {job && status === 'complete' && appliedMode === 'preserve' && (
        <p className="notice">
          {tr(
            'تم الحفاظ على المبالغ والعملات الأصلية.',
            'Original amounts and currencies retained.',
          )}
        </p>
      )}
      {job && status === 'complete' && appliedRate && (
        <p className="notice">
          {tr(
            'المبالغ محوّلة بالسعر الذي اخترته، وليست أسعاراً مرصودة للسوق.',
            'Amounts use your exchange rate and may differ from market prices.',
          )}
        </p>
      )}
      {job && (
        <JobResult
          key={job}
          jobId={job}
          onStatus={setStatus}
          onClear={() => {
            if (status === 'complete') reset();
            else {
              setJob('');
              setStatus('');
            }
          }}
          recovery={recovery}
        />
      )}
      <Disclosure title={tr('إعدادات متقدمة', 'Advanced settings')}>
        <fieldset disabled={working}>
          <label>
            {tr('التعامل مع المبالغ', 'Amount settings')}
            <select value={economic} onChange={(e) => setEconomic(e.target.value)}>
              <option value="estimate">
                {tr('توطين تلقائي مع تمييز التقديرات', 'Localize and flag estimates')}
              </option>
              <option value="preserve">
                {tr('الحفاظ على المبالغ والعملات الأصلية', 'Keep original amounts and currencies')}
              </option>
            </select>
          </label>
          <label>
            {tr('تحويل العملة فقط (اختياري)', 'Convert currency only (optional)')}
            <input
              type="number"
              min="0.0001"
              step="any"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder={tr('سعر التحويل', 'Exchange rate')}
            />
          </label>
          <p className="muted">
            {tr(
              'التحويل ليس تسعيراً للسوق السعودي. لا نضيف ضريبة تلقائياً. عند غموض الحسابات يمكنك الحفاظ على المبالغ.',
              'Conversion does not reflect Saudi market prices. Tax is not added automatically. Keep amounts if calculations are unclear.',
            )}
          </p>
          {job && (
            <button className="secondary" disabled={working} onClick={() => start(payload)}>
              {tr('إعادة المعالجة بهذه الخيارات', 'Run again with these settings')}
            </button>
          )}
        </fieldset>
      </Disclosure>
    </>
  );
}
function Chat({ configured }: { configured?: boolean }) {
  const tr = useText();

  const [domain, setDomain] = useState('employees'),
    [session, setSession] = useState<any>(null),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [plan, setPlan] = useState<Plan | null>(null),
    [job, setJob] = useState(''),
    [history, setHistory] = useState<any[]>([]),
    [historyOpen, setHistoryOpen] = useState(false);
  const epoch = useRef(0),
    end = useRef<HTMLDivElement>(null);
  const labels: Record<string, string> = {
    employees: tr('الموظفون والشركات', 'Employees and companies'),
    commerce: tr('التجارة الإلكترونية', 'E-commerce'),
    university: tr('الطلاب والجامعات', 'Students and universities'),
  };
  async function newSession(d: string) {
    const ticket = ++epoch.current;
    setHistoryOpen(false);
    setDomain(d);
    setSession(null);
    setPlan(null);
    setJob('');
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const s = await post('/sessions', { domain: d });
      if (epoch.current !== ticket) return;
      setSession(s);
    } catch (e) {
      if (epoch.current === ticket) setError((e as Error).message);
    } finally {
      if (epoch.current === ticket) setBusy(false);
    }
  }
  useEffect(() => {
    newSession('employees');
    return () => {
      epoch.current++;
    };
  }, []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [session?.messages.length]);
  async function send() {
    if (busy || !message.trim() || !session) return;
    const ticket = epoch.current;
    setBusy(true);
    setError('');
    try {
      const s = await post('/sessions/' + session.id + '/messages', {
        message,
        local: configured !== true,
      });
      if (ticket !== epoch.current) return;
      setSession(s);
      setPlan(s.plan ?? null);
      setMessage('');
    } catch (e) {
      if (ticket === epoch.current) setError((e as Error).message);
    } finally {
      if (ticket === epoch.current) setBusy(false);
    }
  }
  async function approve() {
    const ticket = epoch.current;
    setBusy(true);
    setError('');
    try {
      const updated = await api('/sessions/' + session.id + '/plan', {
        method: 'PUT',
        body: JSON.stringify(plan),
      });
      if (ticket !== epoch.current) return;
      await post('/sessions/' + session.id + '/approve', { revision: updated.revision });
      if (ticket !== epoch.current) return;
      const j = await post('/sessions/' + session.id + '/generate');
      if (ticket !== epoch.current) return;
      setSession(updated);
      setJob(j.id);
    } catch (e) {
      if (ticket === epoch.current) setError((e as Error).message);
    } finally {
      if (ticket === epoch.current) setBusy(false);
    }
  }
  async function resume(id: string) {
    const ticket = ++epoch.current;
    setSession(null);
    setPlan(null);
    setJob('');
    setMessage('');
    setHistoryOpen(false);
    setBusy(true);
    setError('');
    try {
      const s = await api('/sessions/' + id);
      if (ticket !== epoch.current) return;
      setSession(s);
      setDomain(s.domain);
      setPlan(s.plan ?? null);
      setJob('');
      setHistory([]);
    } catch (e) {
      if (ticket === epoch.current) setError((e as Error).message);
    } finally {
      if (ticket === epoch.current) setBusy(false);
    }
  }
  return (
    <>
      <div className="chat-toolbar">
        <div className="domain-tabs">
          {Object.entries(labels).map(([key, label]) => (
            <button
              className={domain === key ? 'active' : ''}
              key={key}
              aria-pressed={domain === key}
              onClick={() => {
                if (key !== domain) void newSession(key);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div>
          <button className="text-button" onClick={() => newSession(domain)}>
            <Plus size={17} /> {tr('محادثة جديدة', 'New chat')}
          </button>
          <button
            className="text-button"
            aria-expanded={historyOpen}
            onClick={async () => {
              if (historyOpen) {
                setHistoryOpen(false);
                return;
              }
              const ticket = epoch.current;
              try {
                const items = await api<any[]>('/sessions');
                if (ticket === epoch.current) {
                  setHistory(items.filter((s) => s.id !== session?.id));
                  setHistoryOpen(true);
                }
              } catch (e) {
                if (ticket === epoch.current) setError((e as Error).message);
              }
            }}
          >
            <History size={17} /> {tr('السابقة', 'History')}
          </button>
        </div>
      </div>
      {historyOpen && (
        <div className="glass history">
          {history.length === 0 && <p>{tr('لا توجد محادثات سابقة.', 'No previous chats.')}</p>}
          {history.map((s) => (
            <button className="secondary" key={s.id} onClick={() => resume(s.id)}>
              {labels[s.domain]} · {s.id.slice(0, 8)}
            </button>
          ))}
        </div>
      )}
      {configured === false && (
        <div className="notice">
          {tr(
            'وضع القوالب المحلي بدون ذكاء اصطناعي. اختر المجال وأدخل العدد من ١ إلى ١٠٠٠.',
            'Local template mode (no AI). Select a domain and enter a count from 1 to 1000.',
          )}
        </div>
      )}
      {error && (
        <>
          <ErrorBox message={error} />
          {!session && (
            <button className="secondary" disabled={busy} onClick={() => newSession(domain)}>
              {tr('إعادة المحاولة', 'Retry')}
            </button>
          )}
        </>
      )}
      {job && <JobResult key={job} jobId={job} onClear={() => setJob('')} />}
      {!job && (
        <div className={'chat-layout' + (plan ? ' has-plan' : '')}>
          <section className="glass chat-panel">
            <div className="chat-title">
              <span className="assistant-icon">
                <Sparkles size={20} />
              </span>
              <div>
                <strong>{tr('مساعد رصد', 'RASD assistant')}</strong>
                <small>
                  {labels[domain]} {tr('· محادثة مستقلة', '· Separate chat')}
                </small>
              </div>
            </div>
            <div className="messages" aria-live="polite">
              {session?.messages.map((m: any, i: number) => (
                <div key={i} className={'message ' + m.role}>
                  {m.role === 'assistant' && <span className="avatar">{tr('ر', 'R')}</span>}
                  <ConversationText
                    key={session.id + '-' + i}
                    content={
                      i === 0 && configured !== true
                        ? tr('كم سجلًا تحتاج؟', 'How many records do you need?')
                        : m.content
                    }
                    collapsible={m.role === 'assistant'}
                  />
                </div>
              ))}
              {!session && busy && <Busy>{tr('جارٍ إنشاء المحادثة', 'Starting chat')}</Busy>}
              {busy && session && <Busy>{tr('جارٍ إعداد الرد', 'Preparing reply')}</Busy>}
              <div ref={end} />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <textarea
                aria-label={tr('رسالتك لرصد', 'Message RASD')}
                value={message}
                disabled={busy || !session}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  configured !== true
                    ? tr('مثلاً ١٠٠', 'Example: 100')
                    : tr(
                        'مثلاً: شركة مقاولات، 100 موظف، وخمسة أقسام...',
                        'Example: A construction company with 100 employees and five departments…',
                      )
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <button
                className="send-button"
                aria-label={tr('إرسال', 'Send')}
                disabled={busy || !message.trim() || !session}
              >
                <ArrowUp size={21} />
              </button>
            </form>
            <small className="chat-footnote">
              {tr(
                'راجع الخطة قبل اعتمادها. التوليد يبدأ بموافقتك فقط.',
                'Review and approve the plan before generation.',
              )}
            </small>
          </section>
          {plan && <PlanView plan={plan} onChange={setPlan} onGenerate={approve} busy={busy} />}
        </div>
      )}
      {job && (
        <Disclosure title={tr('عرض المحادثة', 'View conversation')}>
          <div className="messages">
            {session?.messages.map((m: any, i: number) => (
              <div className={'message ' + m.role} key={i}>
                <ConversationText
                  content={
                    i === 0 && configured !== true
                      ? tr('كم سجلًا تحتاج؟', 'How many records do you need?')
                      : m.content
                  }
                  collapsible={m.role === 'assistant'}
                />
              </div>
            ))}
          </div>
        </Disclosure>
      )}
    </>
  );
}
function ConversationText({ content, collapsible }: { content: string; collapsible: boolean }) {
  const tr = useText();

  const [expanded, setExpanded] = useState(false);
  const long = collapsible && content.length > 280;
  return (
    <div>
      <p>{long && !expanded ? content.slice(0, 280) + '…' : content}</p>
      {long && (
        <button
          className="text-button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? tr('عرض أقل', 'Show less') : tr('عرض المزيد', 'Show more')}
        </button>
      )}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
