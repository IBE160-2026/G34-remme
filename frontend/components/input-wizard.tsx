"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import { ExampleBadge } from "@/components/example-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { fetchExample, type ExampleResponse } from "@/lib/api/client";
import {
  ANALYSE,
  ANALYSE_HELP,
  ANALYSING,
  CV_KEPT,
  EDIT,
  FIELD_LABEL_ANNONSE,
  FIELD_LABEL_CV,
  NEXT_ANALYSER,
  NEXT_ANNONSE,
  NEXT_HELP,
  ONE_PER_ANALYSIS,
  PRIVACY_NOTICE,
  STEP_ANALYSER,
  STEP_ANNONSE,
  STEP_CV,
  STEPPER_LABEL,
  WIZARD_LABEL,
  TEXT_TOO_LONG,
  UPCOMING_ANNONSE,
  USE_EXAMPLE,
  USE_EXAMPLE_HELP,
  formatCharCount,
  formatStepPrefix,
} from "@/lib/messages";
import { loadFields, saveFields, type Fields } from "@/lib/storage";
import { countChars, isBlank, isTooLong, normalizeNewlines } from "@/lib/text";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3;
type FieldKey = keyof Fields;

export type InputWizardProps = {
  demo: boolean;
  /** The backend's limit from `/api/status`; `null` until it is known. */
  maxChars: number | null;
  /** True while an analysis is in flight: «Analyser», «Endre», the stepper and «Bruk eksempel» are disabled. */
  analyzing?: boolean;
  /** A calm outcome message shown before the step-3 block, or `null`. */
  message?: string | null;
  onAnalyze?: (fields: Fields) => void;
  /** Called when the user changes a field or applies the example (the outcome message is stale then). */
  onEdit?: () => void;
  /**
   * Opens step 1 on mount and focuses the CV field («← Endre CV eller annonse»). The steps that
   * were reached stay reachable while every earlier field is filled.
   */
  startAtCv?: boolean;
  /**
   * Right after «Analyser ny annonse»: the ad field (step 2) takes focus on mount, and the
   * collapsed CV row reads «CV-en er beholdt» while the CV is the text it had at mount.
   */
  cvKept?: boolean;
};

const EMPTY_FIELDS: Fields = { cv: "", annonse: "" };

const STEP_LABELS: Record<Step, string> = { 1: STEP_CV, 2: STEP_ANNONSE, 3: STEP_ANALYSER };

const FIELD_STEPS: { step: 1 | 2; key: FieldKey; label: string; next: string }[] = [
  { step: 1, key: "cv", label: FIELD_LABEL_CV, next: NEXT_ANNONSE },
  { step: 2, key: "annonse", label: FIELD_LABEL_ANNONSE, next: NEXT_ANALYSER },
];

function subscribeNothing() {
  return () => {};
}

/** The first step whose field is blank, or step 3 when both are filled. */
function initialStep(fields: Fields): Step {
  if (isBlank(fields.cv)) return 1;
  if (isBlank(fields.annonse)) return 2;
  return 3;
}

function firstLine(text: string): string {
  return text.split(/\r?\n/).find((line) => line.trim() !== "") ?? "";
}

function isExample(text: string, example: string | undefined): boolean {
  return example !== undefined && normalizeNewlines(text) === normalizeNewlines(example);
}

/**
 * Three-step input wizard (CV – Annonse – Analyser). Stored fields are restored only after
 * hydration: the server render (and the hydration pass) use empty fields, then the body is
 * remounted once with the fields from sessionStorage, so the markup never mismatches.
 */
export function InputWizard(props: InputWizardProps) {
  const restored = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  return <WizardBody key={restored ? "client" : "server"} restore={restored} {...props} />;
}

function WizardBody({
  demo,
  maxChars,
  analyzing = false,
  message = null,
  onAnalyze,
  onEdit,
  startAtCv = false,
  cvKept = false,
  restore,
}: InputWizardProps & { restore: boolean }) {
  const [initial] = useState(() => {
    const fields = restore ? loadFields() : EMPTY_FIELDS;
    return { fields, step: initialStep(fields) };
  });
  const [fields, setFields] = useState<Fields>(initial.fields);
  const [open, setOpen] = useState<Step>(startAtCv ? 1 : initial.step);
  // The furthest step the user has opened. What the stepper shows is capped below at the first
  // blank field, so a step after a cleared field is upcoming again until the field is filled.
  const [furthest, setFurthest] = useState<Step>(initial.step);
  const [example, setExample] = useState<ExampleResponse | null>(null);

  const idBase = useId();
  const textareaRefs = useRef<Record<FieldKey, HTMLTextAreaElement | null>>({
    cv: null,
    annonse: null,
  });
  const analyseRef = useRef<HTMLDivElement | null>(null);
  const focusPending = useRef(startAtCv || cvKept);
  const wasAnalyzing = useRef(analyzing);

  // Fetch the example once in demo mode, so the badges are right after a reload too.
  useEffect(() => {
    if (!demo) return;
    let active = true;
    fetchExample().then((result) => {
      if (active && result) setExample(result);
    });
    return () => {
      active = false;
    };
  }, [demo]);

  // Move focus into a step the user opened.
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    if (open === 1) textareaRefs.current.cv?.focus();
    else if (open === 2) textareaRefs.current.annonse?.focus();
    else analyseRef.current?.focus();
  }, [open]);

  // «Analyser» is disabled while analysing, so the browser drops focus. When the analysis ends
  // in a message (the result view has its own focus), move focus to the step-3 block, right
  // after the message.
  useEffect(() => {
    if (wasAnalyzing.current && !analyzing && message) analyseRef.current?.focus();
    wasAnalyzing.current = analyzing;
  }, [analyzing, message]);

  function openStep(step: Step) {
    focusPending.current = true;
    setOpen(step);
    setFurthest((current) => (step > current ? step : current));
  }

  function changeField(key: FieldKey, value: string) {
    const next = { ...fields, [key]: value };
    setFields(next);
    saveFields(next);
    onEdit?.();
  }

  async function applyExample() {
    const result = await fetchExample();
    if (!result) return;
    const next = { cv: result.cv, annonse: result.annonse };
    setExample(result);
    setFields(next);
    saveFields(next);
    onEdit?.();
    openStep(3);
  }

  const reached = Math.min(furthest, initialStep(fields)) as Step;

  const tooLong = (text: string) => maxChars !== null && isTooLong(text, maxChars);
  const showBadge = (key: FieldKey) => demo && isExample(fields[key], example?.[key]);
  const showCvKept = cvKept && fields.cv === initial.fields.cv;

  const showMessage = !analyzing && Boolean(message);

  const canAnalyse =
    maxChars !== null &&
    !isBlank(fields.cv) &&
    !isBlank(fields.annonse) &&
    !tooLong(fields.cv) &&
    !tooLong(fields.annonse);

  return (
    <section aria-label={WIZARD_LABEL} className="flex flex-col gap-6">
      {demo ? (
        <div className="flex items-center justify-between gap-5 border-b border-rule pb-5">
          <p className="text-body text-ink-muted">{USE_EXAMPLE_HELP}</p>
          <Button variant="secondary" disabled={analyzing} onClick={applyExample}>
            {USE_EXAMPLE}
          </Button>
        </div>
      ) : null}

      <Stepper open={open} reached={reached} disabled={analyzing} onOpen={openStep} />

      {FIELD_STEPS.map(({ step, key, label, next }) => {
        const text = fields[key];
        const fieldId = `${idBase}-${key}`;
        const counterId = `${fieldId}-counter`;
        const errorId = `${fieldId}-error`;
        const labelId = `${fieldId}-label`;
        const over = tooLong(text);
        const counter = formatCharCount(countChars(text), maxChars);
        const badge = showBadge(key) ? <ExampleBadge /> : null;

        if (step === open) {
          return (
            <div key={key} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <StepCircle state="active" number={step} />
                <label htmlFor={fieldId} id={labelId} className="text-label text-ink">
                  {label}
                </label>
                {badge}
              </div>
              <Textarea
                id={fieldId}
                ref={(element) => {
                  textareaRefs.current[key] = element;
                }}
                rows={10}
                readOnly={analyzing}
                value={text}
                onChange={(event) => changeField(key, event.target.value)}
                aria-invalid={over ? true : undefined}
                aria-describedby={over ? `${errorId} ${counterId}` : counterId}
              />
              <div className="flex items-start justify-between gap-4">
                {over ? (
                  <p id={errorId} className="text-body text-status-missing">
                    {TEXT_TOO_LONG}
                  </p>
                ) : (
                  <span />
                )}
                <p
                  id={counterId}
                  className={cn("text-meta", over ? "text-status-missing" : "text-ink-muted")}
                >
                  {counter}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Button
                  variant="primary"
                  disabled={isBlank(text) || analyzing}
                  onClick={() => openStep((step + 1) as Step)}
                >
                  {next}
                </Button>
                <p className="text-meta text-ink-muted">{NEXT_HELP}</p>
              </div>
            </div>
          );
        }

        if (step <= reached) {
          return (
            <div
              key={key}
              className="flex flex-wrap items-center gap-3 border-y border-rule py-3 min-[1280px]:grid min-[1280px]:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto]"
            >
              <StepCircle state={step < reached ? "done" : "reachable"} number={step} />
              <span className="flex flex-wrap items-center gap-2">
                <span id={labelId} className="text-label text-ink">
                  {label}
                </span>
                {badge}
                {key === "cv" && showCvKept ? (
                  <span className="text-label whitespace-nowrap text-status-met">{CV_KEPT}</span>
                ) : null}
              </span>
              <span className="min-w-0 flex-1 basis-24 truncate text-body text-ink-muted">
                {firstLine(text)}
              </span>
              <span
                className={cn(
                  "text-meta whitespace-nowrap",
                  over ? "text-status-missing" : "text-ink-muted",
                )}
              >
                {counter}
              </span>
              <button
                type="button"
                aria-describedby={labelId}
                disabled={analyzing}
                onClick={() => openStep(step)}
                className="text-label text-clay disabled:cursor-not-allowed disabled:text-ink-muted disabled:decoration-ink-muted underline decoration-clay decoration-1 underline-offset-2 outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid"
              >
                {EDIT}
              </button>
            </div>
          );
        }

        return (
          <div key={key} className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <StepCircle state="upcoming" number={step} />
              <span className="text-label text-ink-muted">{label}</span>
            </div>
            {step === 2 && isBlank(text) ? (
              <p className="pl-[calc(var(--spacing-5)+var(--spacing-3))] text-meta text-ink-muted">
                {UPCOMING_ANNONSE}
              </p>
            ) : null}
          </div>
        );
      })}

      <div aria-live="polite">
        {analyzing ? (
          <p className="sr-only">{ANALYSING}</p>
        ) : showMessage ? (
          <p className="border-y border-rule py-5 font-serif text-lede text-ink">{message}</p>
        ) : null}
      </div>

      <div
        ref={analyseRef}
        tabIndex={-1}
        className={cn(
          "flex flex-col gap-3 pt-5 outline-none focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid",
          // The message already has a hairline below it; a second one here would make three.
          showMessage ? null : "border-t border-rule",
        )}
      >
        <p className="text-meta text-ink-muted">{ONE_PER_ANALYSIS}</p>
        <p className="text-body text-ink">{PRIVACY_NOTICE}</p>
        <div>
          <Button
            variant="primary"
            disabled={!canAnalyse || analyzing}
            onClick={() => {
              if (canAnalyse && !analyzing) onAnalyze?.({ cv: fields.cv, annonse: fields.annonse });
            }}
          >
            {analyzing ? ANALYSING : ANALYSE}
          </Button>
        </div>
        <p className="text-meta text-ink-muted">{ANALYSE_HELP}</p>
      </div>
    </section>
  );
}

function Stepper({
  open,
  reached,
  disabled,
  onOpen,
}: {
  open: Step;
  reached: Step;
  disabled: boolean;
  onOpen: (step: Step) => void;
}) {
  const steps: Step[] = [1, 2, 3];
  return (
    <ol aria-label={STEPPER_LABEL} className="flex flex-wrap items-center gap-3">
      {steps.map((step) => {
        const label = STEP_LABELS[step];
        const state =
          step === open
            ? "active"
            : step < reached
              ? "done"
              : step === reached
                ? "reachable"
                : "upcoming";
        const content = (
          <>
            <StepCircle state={state} number={step} />
            {/* «Steg 3: Analyser»: a unique name that still contains the visible label. The space
                after the hidden prefix keeps the words apart in every name computation; a flex
                container drops it from the layout. */}
            <span className="sr-only">{formatStepPrefix(step)}</span>{" "}
            <span
              className={cn("text-label", state === "upcoming" ? "text-ink-muted" : "text-ink")}
            >
              {label}
            </span>
          </>
        );
        return (
          <li key={step} className="flex items-center gap-3">
            {step > 1 ? <span aria-hidden="true" className="h-px w-6 bg-rule" /> : null}
            {step === open ? (
              <span aria-current="step" className="flex items-center gap-2">
                {content}
              </span>
            ) : step <= reached ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onOpen(step)}
                className="flex items-center gap-2 rounded outline-none disabled:cursor-not-allowed focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:outline-solid"
              >
                {content}
              </button>
            ) : (
              <span className="flex items-center gap-2">{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

type CircleState = "done" | "active" | "reachable" | "upcoming";

function StepCircle({ state, number }: { state: CircleState; number: number }) {
  if (state === "done") {
    return (
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" className="shrink-0">
        <circle cx="12" cy="12" r="12" className="fill-ink" />
        <path
          d="M7 12.5l3.2 3.2L17 9"
          fill="none"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-on-ink"
        />
      </svg>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full text-meta",
        state === "active" &&
          "border-[1.5px] border-ink text-ink outline-[1.5px] outline-offset-2 outline-ink outline-solid",
        state === "reachable" && "border-[1.5px] border-ink text-ink",
        state === "upcoming" && "border border-rule text-ink-muted",
      )}
    >
      {number}
    </span>
  );
}
