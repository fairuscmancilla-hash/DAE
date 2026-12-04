import { useRef, useState } from "react";
import { orderTotal } from "./orderTotal.js";
import { validateOrder } from "./validateOrder.js";

export const STEPS = ["datos", "pago", "resumen"];
const FIELDS_BY_STEP = { datos: ["name", "email", "phone", "address"], pago: ["payment"], resumen: [] };
const EMPTY_FORM = { name: "", email: "", phone: "", address: "", method: "card" };

export function useCheckout({ lines, catalog, createOrder }) {
  const [step, setStep] = useState("datos");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);

  // Fix 5: the AI cleared the form on every step change (useEffect on [step]). The form lives in one state that
  // survives Back and Continue; next() and back() clear only the errors.

  const toOrder = () => ({
    customer: { name: form.name, email: form.email, phone: form.phone, address: form.address },
    lines: lines.map((l) => ({ productId: l.productId, qty: l.qty, price: l.price })),
    payment: { method: form.method },
  });

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const next = () => {
    if (step === "resumen" || step === "confirmado") return false;
    const found = validateOrder(toOrder(), catalog).filter((e) => FIELDS_BY_STEP[step].includes(e.field));
    if (found.length > 0) {
      setErrors(Object.fromEntries(found.map((e) => [e.field, e.code])));
      return false;
    }
    setErrors({});
    setStep(STEPS[STEPS.indexOf(step) + 1]);
    return true;
  };

  const back = () => {
    const i = STEPS.indexOf(step);
    setErrors({});
    if (i <= 0) return;
    setError(null);
    setStep(STEPS[i - 1]);
  };

  const submit = async () => {
    // Fix 6: `submitting` is state, so two calls before React renders again both read false. The ref changes
    // synchronously and blocks the second call in the same instant.
    if (step !== "resumen" || inFlight.current) return null;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const created = await createOrder({ ...toOrder(), total: orderTotal(lines, catalog).total });
      setOrder(created);
      setStep("confirmado");
      return created;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const reset = () => {
    setStep("datos");
    setForm(EMPTY_FORM);
    setErrors({});
    setOrder(null);
    setError(null);
  };

  return { step, form, errors, submitting, order, error, setField, next, back, submit, reset };
}
