import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Send, X } from 'lucide-react';
import { MACHINE_BRANDS } from '../data/catalog';
import { usePageMeta } from '../lib/usePageMeta';
import { createFolio, isValidPhone, isValidYear } from '../lib/forms';
import { buildDiagnosticMessage, whatsappUrl } from '../lib/whatsapp';
import { btnInk, eyebrow, labelClass } from '../lib/ui';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SelectField, TextAreaField, TextField } from '../components/form/Fields';
import {
  DiagnosticSummaryCard,
  type DiagnosticSummaryData,
} from '../components/DiagnosticSummaryCard';

const SYMPTOMS = [
  'Vibración al acelerar o en carretera',
  'Golpeteo o crujido en curvas',
  'Juego o holgura en la cruceta',
  'Rotura de horquilla o yugo',
  'Desbalanceo a alta velocidad',
  'Otro síntoma (descríbelo abajo)',
];

const SIGNALS = [
  'Vibración que aumenta con la velocidad',
  'Golpeteo al arrancar o en curvas',
  'Juego o fuga de grasa en la cruceta',
  'Yugo o estriado gastado',
  'Vibración después de una reparación',
];

const MEDIA_LIMIT_BYTES = 25 * 1024 * 1024;

interface DiagnosticValues {
  brand: string;
  model: string;
  year: string;
  symptom: string;
  description: string;
  name: string;
  phone: string;
}

type DiagnosticField = keyof DiagnosticValues;

const FIELD_ORDER: DiagnosticField[] = [
  'brand',
  'model',
  'year',
  'symptom',
  'description',
  'name',
  'phone',
];

const FIELD_IDS: Record<DiagnosticField, string> = {
  brand: 'diag-brand',
  model: 'diag-model',
  year: 'diag-year',
  symptom: 'diag-symptom',
  description: 'diag-description',
  name: 'diag-name',
  phone: 'diag-phone',
};

function validateDiagnostic(values: DiagnosticValues): Partial<Record<DiagnosticField, string>> {
  const errors: Partial<Record<DiagnosticField, string>> = {};
  if (!values.brand) errors.brand = 'Selecciona la marca del equipo.';
  if (!values.model.trim()) errors.model = 'Indica el modelo o equipo, por ejemplo: Tractor 285.';
  if (!isValidYear(values.year)) errors.year = 'Escribe un año válido, por ejemplo 2014.';
  if (!values.symptom) errors.symptom = 'Selecciona el síntoma principal.';
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Escribe tu nombre para contactarte.';
  }
  if (!isValidPhone(values.phone)) {
    errors.phone = 'Escribe un teléfono válido, por ejemplo 0414-555-0011.';
  }
  return errors;
}

export function DiagnosticPage() {
  usePageMeta('/diagnostico');

  const [values, setValues] = useState<DiagnosticValues>({
    brand: '',
    model: '',
    year: '',
    symptom: '',
    description: '',
    name: '',
    phone: '',
  });
  const [errors, setErrors] = useState<Partial<Record<DiagnosticField, string>>>({});
  const [media, setMedia] = useState<File | null>(null);
  const [mediaError, setMediaError] = useState('');
  const [request, setRequest] = useState<{ folio: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(() => {
    if (!media) return null;
    return {
      url: URL.createObjectURL(media),
      kind: media.type.startsWith('video/') ? ('video' as const) : ('image' as const),
    };
  }, [media]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const message = useMemo(
    () =>
      buildDiagnosticMessage({
        folio: request?.folio ?? 'Borrador',
        brand: values.brand,
        model: values.model.trim(),
        year: values.year.trim(),
        symptom: values.symptom,
        description: values.description,
        hasMedia: Boolean(media),
        name: values.name.trim(),
        phone: values.phone.trim(),
      }),
    [request?.folio, values, media]
  );

  const whatsappHref = useMemo(() => whatsappUrl(message), [message]);

  const summaryData: DiagnosticSummaryData = {
    brand: values.brand,
    model: values.model.trim(),
    year: values.year.trim(),
    symptom: values.symptom,
    description: values.description,
    mediaName: media?.name ?? null,
    name: values.name.trim(),
    phone: values.phone.trim(),
  };

  const setField = <K extends DiagnosticField>(field: K, value: DiagnosticValues[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (errors[field]) {
      const nextErrors = validateDiagnostic(next);
      setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
    }
  };

  const validateSingle = (field: DiagnosticField) => {
    const nextErrors = validateDiagnostic(values);
    setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
  };

  const scrollToField = (field: DiagnosticField) => {
    const element = document.getElementById(FIELD_IDS[field]);
    element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    (element as HTMLElement | null)?.focus({ preventScroll: true });
  };

  const handleMediaChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setMediaError('');
    if (!file) {
      setMedia(null);
      return;
    }
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setMediaError('Selecciona una foto o un video (JPG, PNG, MP4, MOV…).');
      event.target.value = '';
      return;
    }
    if (file.size > MEDIA_LIMIT_BYTES) {
      setMediaError('El archivo no puede superar 25 MB.');
      event.target.value = '';
      return;
    }
    setMedia(file);
  };

  const removeMedia = () => {
    setMedia(null);
    setMediaError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateDiagnostic(values);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      setShareNote('');
      scrollToField(firstInvalid);
      return;
    }

    const folio = request?.folio ?? createFolio('DIAG');
    const text = buildDiagnosticMessage({
      folio,
      brand: values.brand,
      model: values.model.trim(),
      year: values.year.trim(),
      symptom: values.symptom,
      description: values.description,
      hasMedia: Boolean(media),
      name: values.name.trim(),
      phone: values.phone.trim(),
    });
    const href = whatsappUrl(text);

    setRequest({ folio });
    setCopied(false);
    setShareNote('');

    const nav = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
    if (media && typeof navigator.share === 'function' && (!nav.canShare || nav.canShare({ files: [media] }))) {
      try {
        await navigator.share({ files: [media], text, title: 'Diagnóstico — Gollo Cardan' });
        setShareNote(`Ficha ${folio} compartida con tu archivo adjunto.`);
        return;
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') {
          setShareNote('No se compartió el archivo. Puedes abrir WhatsApp y enviarlo cuando quieras.');
          return;
        }
      }
    }

    if (media) {
      setShareNote(
        `Ficha ${folio} lista. Abre WhatsApp y adjunta tu foto o video desde el chat.`
      );
    }
    window.open(href, '_blank', 'noopener,noreferrer');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleEdit = () => {
    setRequest(null);
    setShareNote('');
    document
      .getElementById('diagnostic-form')
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    document.getElementById('diag-brand')?.focus({ preventScroll: true });
  };

  return (
    <>
      <section className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
          <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Diagnóstico' }]} />
          <p className={`${eyebrow} mt-4 text-amber-deep`}>Servicio de taller</p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl lg:text-5xl">
            Diagnóstico de cardán y transmisión
          </h1>
          <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-steel sm:text-base">
            Cuéntanos qué hace tu equipo: vibra, golpea o cruje. Mientras más datos nos des, mejor
            podemos preparar la revisión en taller. Puedes adjuntar una foto o un video corto.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <form
              id="diagnostic-form"
              noValidate
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              <div className="space-y-5 rounded-plate border-2 border-ink bg-surface p-5 sm:p-6">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                  1 · El equipo y el síntoma
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    id={FIELD_IDS.brand}
                    label="Marca del equipo"
                    value={values.brand}
                    onChange={(event) => setField('brand', event.target.value)}
                    onBlur={() => validateSingle('brand')}
                    error={errors.brand}
                  >
                    <option value="">Selecciona la marca…</option>
                    {MACHINE_BRANDS.map((brand) => (
                      <option key={brand} value={brand}>
                        {brand}
                      </option>
                    ))}
                  </SelectField>

                  <TextField
                    id={FIELD_IDS.model}
                    label="Modelo o equipo"
                    value={values.model}
                    onChange={(event) => setField('model', event.target.value)}
                    onBlur={() => validateSingle('model')}
                    error={errors.model}
                    placeholder="Ej.: Tractor 285"
                    autoComplete="off"
                  />

                  <TextField
                    id={FIELD_IDS.year}
                    label="Año del equipo"
                    optional
                    inputMode="numeric"
                    maxLength={4}
                    value={values.year}
                    onChange={(event) =>
                      setField('year', event.target.value.replace(/[^\d]/g, ''))
                    }
                    onBlur={() => validateSingle('year')}
                    error={errors.year}
                    placeholder="Ej.: 2014"
                    autoComplete="off"
                  />

                  <SelectField
                    id={FIELD_IDS.symptom}
                    label="Síntoma principal"
                    value={values.symptom}
                    onChange={(event) => setField('symptom', event.target.value)}
                    onBlur={() => validateSingle('symptom')}
                    error={errors.symptom}
                  >
                    <option value="">¿Qué hace tu equipo?</option>
                    {SYMPTOMS.map((symptom) => (
                      <option key={symptom} value={symptom}>
                        {symptom}
                      </option>
                    ))}
                  </SelectField>
                </div>

                <TextAreaField
                  id={FIELD_IDS.description}
                  label="Cuéntanos con más detalle"
                  optional
                  maxLength={600}
                  value={values.description}
                  onChange={(event) => setField('description', event.target.value)}
                  placeholder="Ej.: el cardán vibra desde que cambié la cruceta, el golpeteo aparece al girar el volante…"
                />

                <div>
                  <label htmlFor="diag-media" className={labelClass}>
                    Foto o video del equipo{' '}
                    <span className="font-normal normal-case tracking-normal text-steel/80">
                      (opcional)
                    </span>
                  </label>
                  <input
                    ref={fileInputRef}
                    id="diag-media"
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleMediaChange}
                    aria-invalid={mediaError ? true : undefined}
                    aria-describedby={mediaError ? 'diag-media-error' : 'diag-media-hint'}
                    className="block w-full cursor-pointer rounded-plate border-2 border-dashed border-ink/25 bg-paper p-3 text-sm text-steel file:mr-3 file:cursor-pointer file:rounded-plate file:border-2 file:border-ink file:bg-surface file:px-3.5 file:py-2 file:font-mono file:text-[11px] file:font-semibold file:uppercase file:tracking-[0.08em] file:text-ink                     hover:file:bg-amber"
                  />
                  {mediaError ? (
                    <p
                      id="diag-media-error"
                      role="alert"
                      className="mt-1.5 flex items-start gap-1.5 text-[12px] font-semibold text-red"
                    >
                      <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {mediaError}
                    </p>
                  ) : (
                    <p id="diag-media-hint" className="mt-1.5 text-[12px] leading-snug text-steel">
                      JPG, PNG, MP4 o MOV · hasta 25 MB. Se comparte desde tu dispositivo al enviar
                      por WhatsApp.
                    </p>
                  )}

                  {preview && media && (
                    <div className="mt-3 flex items-start gap-3 rounded-plate border border-ink/15 bg-paper p-3">
                      {preview.kind === 'image' ? (
                        <img
                          src={preview.url}
                          alt={`Vista previa de ${media.name}`}
                          className="h-20 w-20 rounded-plate border border-ink/15 object-cover"
                        />
                      ) : (
                        <video
                          src={preview.url}
                          muted
                          playsInline
                          className="h-20 w-32 rounded-plate border border-ink/15 bg-ink object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{media.name}</p>
                        <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.06em] text-steel">
                          {(media.size / (1024 * 1024)).toFixed(1)} MB
                        </p>
                        <button
                          type="button"
                          onClick={removeMedia}
                          className="mt-2 inline-flex items-center gap-1 text-[12px] font-extrabold uppercase tracking-[0.06em] text-ink underline decoration-amber decoration-2 underline-offset-4"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Quitar archivo
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-5 rounded-plate border-2 border-ink bg-surface p-5 sm:p-6">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                  2 · Cómo te contactamos
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id={FIELD_IDS.name}
                    label="Nombre y apellido"
                    value={values.name}
                    onChange={(event) => setField('name', event.target.value)}
                    onBlur={() => validateSingle('name')}
                    error={errors.name}
                    placeholder="Ej.: Luis Pérez"
                    autoComplete="name"
                  />
                  <TextField
                    id={FIELD_IDS.phone}
                    label="Teléfono / WhatsApp"
                    type="tel"
                    inputMode="tel"
                    value={values.phone}
                    onChange={(event) => setField('phone', event.target.value)}
                    onBlur={() => validateSingle('phone')}
                    error={errors.phone}
                    placeholder="0414-555-0011"
                    autoComplete="tel"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="submit" className={`${btnInk} w-full sm:w-auto`}>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Enviar diagnóstico por WhatsApp
                </button>
                <p className="text-[12px] leading-relaxed text-steel">
                  Revisamos el caso y te decimos cuándo llevarlo al taller.
                </p>
              </div>
            </form>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <DiagnosticSummaryCard
              data={summaryData}
              folio={request?.folio ?? null}
              whatsappHref={whatsappHref}
              submitted={Boolean(request)}
              copied={copied}
              shareNote={shareNote}
              onCopy={handleCopy}
              onEdit={handleEdit}
            />

            <div className="overflow-hidden rounded-plate border-2 border-ink bg-surface">
              <img
                src="/images/taller-soldadura.webp"
                alt="Soldador reparando un eje de cardán en el taller"
                width={1152}
                height={864}
                loading="lazy"
                decoding="async"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="p-5">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                  Señales de que el cardán pide taller
                </h2>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/85">
                  {SIGNALS.map((signal) => (
                    <li key={signal} className="flex gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-green"
                        aria-hidden="true"
                      />
                      <span>{signal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <p className="sr-only" role="status">
          {copied ? 'Resumen copiado al portapapeles.' : ''}
        </p>
      </section>
    </>
  );
}
