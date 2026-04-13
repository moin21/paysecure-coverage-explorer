import { useState } from 'react';
import { submitInquiry } from '../lib/api';
import { VOLUME_OPTIONS, REFERRAL_OPTIONS } from '../lib/constants';

export default function InquiryForm({
  isOpen,
  onClose,
  basketItems,
  onClearBasket,
}) {
  const [form, setForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    monthlyVolume: '',
    notes: '',
    referralSource: '',
    gdprConsent: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  // Derive regions and methods from basket
  const regionsOfInterest = [...new Set(basketItems.map((i) => i.country))];
  const paymentMethods = [...new Set(basketItems.map((i) => i.method))];

  const validate = () => {
    const errs = {};
    if (!form.companyName.trim()) errs.companyName = 'Required';
    if (!form.contactName.trim()) errs.contactName = 'Required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errs.email = 'Valid email required';
    if (regionsOfInterest.length === 0 && basketItems.length === 0)
      errs.regions = 'Select at least one country/method';
    if (!form.gdprConsent) errs.gdprConsent = 'Required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await submitInquiry({
        companyName: form.companyName,
        contactName: form.contactName,
        email: form.email,
        regionsOfInterest,
        paymentMethods,
        monthlyVolume: form.monthlyVolume || undefined,
        notes: form.notes || undefined,
        referralSource: form.referralSource || undefined,
        gdprConsent: 'true',
      });
      setSubmitted(true);
      onClearBasket();
    } catch (err) {
      if (err.errors) {
        const fieldErrors = {};
        err.errors.forEach((e) => {
          fieldErrors[e.path] = e.msg;
        });
        setErrors(fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-bg-card border-l border-border z-[60] flex flex-col shadow-2xl overflow-y-auto max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:max-h-[85vh] max-lg:max-w-full max-lg:rounded-t-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-bg-card z-10">
          <h2 className="text-xl font-semibold text-accent-white">
            {submitted ? 'Inquiry Submitted' : 'Start Inquiry'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-brand-purple/10 transition-colors text-text-muted hover:text-accent-white"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {submitted ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <div className="w-16 h-16 bg-status-live/20 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-status-live" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-accent-white mb-2">
              Thank you!
            </h3>
            <p className="text-text-muted">
              We'll review your requirements and get back within 1 business day.
            </p>
            <button
              onClick={onClose}
              className="mt-6 px-6 py-2.5 bg-brand-purple text-white rounded-lg hover:bg-brand-purple-light transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 p-5 space-y-4">
            {/* Selected items summary */}
            {basketItems.length > 0 && (
              <div className="bg-bg-primary/50 rounded-lg p-3 space-y-1">
                <p className="text-xs text-text-muted uppercase tracking-wider">Selected Coverage</p>
                <div className="flex flex-wrap gap-1.5">
                  {basketItems.map((item, i) => (
                    <span
                      key={i}
                      className="text-xs bg-brand-purple/20 text-brand-purple-light px-2 py-1 rounded"
                    >
                      {item.country} — {item.method}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Company Name */}
            <Field
              label="Company Name"
              required
              error={errors.companyName}
            >
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
                className="input-field"
                placeholder="Your company"
              />
            </Field>

            {/* Contact Name */}
            <Field label="Your Name" required error={errors.contactName}>
              <input
                type="text"
                value={form.contactName}
                onChange={(e) => updateField('contactName', e.target.value)}
                className="input-field"
                placeholder="Full name"
              />
            </Field>

            {/* Email */}
            <Field label="Work Email" required error={errors.email}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="input-field"
                placeholder="you@company.com"
              />
            </Field>

            {/* Monthly Volume */}
            <Field label="Estimated Monthly Volume">
              <select
                value={form.monthlyVolume}
                onChange={(e) => updateField('monthlyVolume', e.target.value)}
                className="input-field"
              >
                <option value="">Select range</option>
                {VOLUME_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </Field>

            {/* Notes */}
            <Field label="Additional Notes">
              <textarea
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                className="input-field min-h-[80px] resize-y"
                placeholder="Any specific requirements..."
              />
            </Field>

            {/* Referral */}
            <Field label="How did you hear about us?">
              <select
                value={form.referralSource}
                onChange={(e) => updateField('referralSource', e.target.value)}
                className="input-field"
              >
                <option value="">Select option</option>
                {REFERRAL_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </Field>

            {/* GDPR */}
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.gdprConsent}
                onChange={(e) => updateField('gdprConsent', e.target.checked)}
                className="mt-1 accent-brand-purple"
              />
              <span className="text-sm text-text-muted">
                I consent to Paysecure processing my data to respond to this inquiry.{' '}
                {errors.gdprConsent && (
                  <span className="text-red-400">{errors.gdprConsent}</span>
                )}
              </span>
            </label>

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-brand-purple text-white rounded-lg hover:bg-brand-purple-light transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        )}
      </div>
    </>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-text-muted mb-1">
        {label}
        {required && <span className="text-brand-purple ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}
