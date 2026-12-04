import { useRef, useState } from "react";
import { orderTotal } from "./orderTotal.js";
import { validateOrder } from "./validateOrder.js";

export const STEPS = ["datos", "pago", "resumen"];
export const EMPTY_FORM = { name: "", email: "", phone: "", address: "", method: "card" };

// Fields that each step is responsible for, as validateOrder names them.
const FIELDS_BY_STEP = {
  datos: ["name", "email", "phone", "address"],
  pago: ["payment"],
  resumen: [],
};

// Part 5: the step-by-step checkout hook. Steps: "datos" -> "pago" -> "resumen" and, once the order is created,
// "confirmado". `createOrder` is injected (it talks to the server), so a test controls when and how it answers.
//
// The whole form lives in ONE state object that never resets when the step changes: going Back or Continue keeps
// everything the person typed. The browser validation only helps; the server validates again in createOrder.
export function useCheckout({ lines, catalog, createOrder }) {
  const [step, setStep] = useState("datos");
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  // A ref changes synchronously: two clicks in the same instant see the same `submitting` state (React has not
  // rendered yet), but the second one already sees inFlight.current === true and sends nothing.
  const inFlight = useRef(false);

  const toPayload = () => ({
    customer: { name: form.name, email: form.email, phone: form.phone, address: form.address },
    lines: lines.map((line) => ({ productId: line.productId, qty: line.qty, price: line.price })),
    payment: { method: form.method },
  });

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const next = () => {
    const fields = FIELDS_BY_STEP[step];
    if (!fields || step === "resumen") return false;
    const found = validateOrder(toPayload(), catalog).filter((e) => fields.includes(e.field));
    if (found.length > 0) {
      setErrors(Object.fromEntries(found.map((e) => [e.field, e.code])));
      return false;
    }
    setErrors({});
    setStep(STEPS[STEPS.indexOf(step) + 1]);
    return true;
  };

  const back = () => {
    const index = STEPS.indexOf(step);
    setErrors({});
    setError(null);
    if (index > 0) setStep(STEPS[index - 1]);
  };

  const submit = async () => {
    if (step !== "resumen" || inFlight.current) return null;
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const payload = toPayload();
      // The total sent here is only the browser estimate; the server recomputes it with the catalog.
      const created = await createOrder({ ...payload, total: orderTotal(payload.lines, catalog).total });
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
    inFlight.current = false;
    setStep("datos");
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitting(false);
    setOrder(null);
    setError(null);
  };

  return { step, form, errors, submitting, order, error, setField, next, back, submit, reset };
}
