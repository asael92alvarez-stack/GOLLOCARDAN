import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Send } from 'lucide-react';
import {
  CATEGORIES,
  MACHINE_BRANDS,
  getCategoryParts,
  getPart,
} from '../data/catalog';
import { usePageMeta } from '../lib/usePageMeta';
import { createFolio, isValidPhone, isValidYear } from '../lib/forms';
import { buildQuoteMessage, whatsappUrl } from '../lib/whatsapp';
import { btnInk, eyebrow } from '../lib/ui';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { QuantityStepper, SelectField, TextAreaField, TextField } from '../components/form/Fields';
import { QuoteSummaryCard, type QuoteSummaryData } from '../components/QuoteSummaryCard';

interface QuoteFormValues {
  partSku: string;
  brand: string;
  model: string;
  year: string;
  quantity: number;
  name: string;
  phone: string;
  notes: string;
}

type QuoteField = keyof QuoteFormValues;

const FIELD_ORDER: QuoteField[] = [
  'partSku',
  'brand',
  'model',
  'year',
  'quantity',
  'name',
  'phone',
  'notes',
];

const FIELD_IDS: Record<QuoteField, string> = {
  partSku: 'quote-part',
  brand: 'quote-brand',
  model: 'quote-model',
  year: 'quote-year',
  quantity: 'quote-quantity',
  name: 'quote-name',
  phone: 'quote-phone',
  notes: 'quote-notes',
};

function validateQuote(values: QuoteFormValues): Partial<Record<QuoteField, string>> {
  const errors: Partial<Record<QuoteField, string>> = {};
  if (!values.brand) errors.brand = 'Selecciona la marca del equipo.';
  if (!values.model.trim()) errors.model = 'Indica el modelo o equipo, por ejemplo: Tractor 285.';
  if (!isValidYear(values.year)) errors.year = 'Escribe un año válido, por ejemplo 2014.';
  if (!values.name.trim() || values.name.trim().length < 2) {
    errors.name = 'Escribe tu nombre para la cotización.';
  }
  if (!isValidPhone(values.phone)) {
    errors.phone = 'Escribe un teléfono válido, por ejemplo 0414-555-0011.';
  }
  if (values.quantity < 1 || values.quantity > 99) {
    errors.quantity = 'La cantidad debe estar entre 1 y 99.';
  }
  return errors;
}

export function QuotePage() {
  usePageMeta('/cotizacion');

  const [searchParams] = useSearchParams();
  const preselected = getPart(searchParams.get('repuesto') ?? '');
  const hasQuery = searchParams.has('repuesto');

  const [values, setValues] = useState<QuoteFormValues>(() => ({
    partSku: preselected?.sku ?? '',
    brand: '',
    model: '',
    year: '',
    quantity: 1,
    name: '',
    phone: '',
    notes: '',
  }));
  const [errors, setErrors] = useState<Partial<Record<QuoteField, string>>>({});
  const [request, setRequest] = useState<{ folio: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedPart = values.partSku ? getPart(values.partSku) : undefined;
  const partLabel = selectedPart
    ? `${selectedPart.name} (${selectedPart.sku})`
    : 'Asesoría: repuesto o reparación a definir';

  const message = useMemo(
    () =>
      buildQuoteMessage({
        folio: request?.folio ?? 'Borrador',
        partLabel,
        quantity: values.quantity,
        brand: values.brand,
        model: values.model.trim(),
        year: values.year.trim(),
        name: values.name.trim(),
        phone: values.phone.trim(),
        notes: values.notes,
      }),
    [partLabel, request?.folio, values]
  );

  const whatsappHref = useMemo(() => whatsappUrl(message), [message]);

  const summaryData: QuoteSummaryData = {
    partLabel,
    partSku: selectedPart?.sku ?? null,
    unitPriceUsd: selectedPart?.priceUsd ?? null,
    quantity: values.quantity,
    brand: values.brand,
    model: values.model.trim(),
    year: values.year.trim(),
    name: values.name.trim(),
    phone: values.phone.trim(),
    notes: values.notes,
  };

  const setField = <K extends QuoteField>(field: K, value: QuoteFormValues[K]) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (errors[field]) {
      const nextErrors = validateQuote(next);
      setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
    }
  };

  const validateSingle = (field: QuoteField) => {
    const nextErrors = validateQuote(values);
    setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
  };

  const scrollToField = (field: QuoteField) => {
    const element = document.getElementById(FIELD_IDS[field]);
    element?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    (element as HTMLElement | null)?.focus({ preventScroll: true });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateQuote(values);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      scrollToField(firstInvalid);
      return;
    }

    const folio = request?.folio ?? createFolio('COT');
    const href = whatsappUrl(
      buildQuoteMessage({
        folio,
        partLabel,
        quantity: values.quantity,
        brand: values.brand,
        model: values.model.trim(),
        year: values.year.trim(),
        name: values.name.trim(),
        phone: values.phone.trim(),
        notes: values.notes,
      })
    );
    setRequest({ folio });
    setCopied(false);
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
    document.getElementById('quote-form')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    document.getElementById('quote-part')?.focus({ preventScroll: true });
  };

  return (
    <>
      <section className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
          <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Cotización' }]} />
          <p className={`${eyebrow} mt-4 text-amber-deep`}>Cotización</p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] text-ink sm:text-4xl lg:text-5xl">
            Cotiza tu repuesto o reparación
          </h1>
          <p className="mt-3 max-w-2xl text-pretty text-sm leading-relaxed text-steel sm:text-base">
            Completa los datos del equipo y del repuesto que necesitas. Al enviar abrimos WhatsApp
            con tu solicitud lista para revisarla y mandarla al taller.
          </p>
          {hasQuery && preselected && (
            <p className="mt-4 inline-flex rounded-plate border border-amber/60 bg-amber-soft px-3 py-2 text-[13px] font-semibold text-amber-deep">
              Precargamos el repuesto seleccionado: {preselected.name} ({preselected.sku}).
            </p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <form
            id="quote-form"
            noValidate
            onSubmit={handleSubmit}
            className="space-y-6 lg:col-span-7"
          >
            <div className="space-y-5 rounded-plate border-2 border-ink bg-surface p-5 sm:p-6">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                1 · Repuesto y equipo
              </h2>

              <SelectField
                id={FIELD_IDS.partSku}
                label="Repuesto que necesitas"
                value={values.partSku}
                onChange={(event) => setField('partSku', event.target.value)}
                hint="Si no estás seguro, deja la asesoría y describe el equipo más abajo."
              >
                <option value="">Asesoría / no estoy seguro</option>
                {CATEGORIES.map((category) => (
                  <optgroup key={category.id} label={category.name}>
                    {getCategoryParts(category.id).map((part) => (
                      <option key={part.sku} value={part.sku}>
                        {part.name} — {part.sku}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </SelectField>

              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  id={FIELD_IDS.brand}
                  label="Marca del equipo"
                  value={values.brand}
                  onChange={(event) => setField('brand', event.target.value)}
                  onBlur={() => validateSingle('brand')}
                  error={errors.brand}
                  autoComplete="off"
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
                  placeholder="Ej.: Tractor 285, rastra de tiro"
                  autoComplete="off"
                />

                <TextField
                  id={FIELD_IDS.year}
                  label="Año del equipo"
                  optional
                  inputMode="numeric"
                  maxLength={4}
                  value={values.year}
                  onChange={(event) => setField('year', event.target.value.replace(/[^\d]/g, ''))}
                  onBlur={() => validateSingle('year')}
                  error={errors.year}
                  placeholder="Ej.: 2014"
                  autoComplete="off"
                />

                <QuantityStepper
                  id={FIELD_IDS.quantity}
                  label="Cantidad"
                  value={values.quantity}
                  onChange={(value) => setField('quantity', value)}
                  error={errors.quantity}
                />
              </div>
            </div>

            <div className="space-y-5 rounded-plate border-2 border-ink bg-surface p-5 sm:p-6">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-deep">
                2 · Tus datos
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

              <TextAreaField
                id={FIELD_IDS.notes}
                label="Notas para el taller"
                optional
                maxLength={600}
                value={values.notes}
                onChange={(event) => setField('notes', event.target.value)}
                placeholder="Cuéntanos si necesitas instalación, balanceo o alguna medida especial."
                hint="Máximo 600 caracteres."
              />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="submit" className={`${btnInk} w-full sm:w-auto`}>
                <Send className="h-4 w-4" aria-hidden="true" />
                Enviar solicitud por WhatsApp
              </button>
              <p className="text-[12px] leading-relaxed text-steel">
                Te respondemos en horario de taller: {siteHoursShort()}.
              </p>
            </div>
          </form>

          <div className="lg:col-span-5">
            <QuoteSummaryCard
              data={summaryData}
              folio={request?.folio ?? null}
              whatsappHref={whatsappHref}
              submitted={Boolean(request)}
              copied={copied}
              onCopy={handleCopy}
              onEdit={handleEdit}
            />
            <p className="sr-only" role="status">
              {copied ? 'Resumen copiado al portapapeles.' : ''}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

function siteHoursShort(): string {
  return 'lun a vie 8:00–17:00, sáb 8:00–13:00';
}
