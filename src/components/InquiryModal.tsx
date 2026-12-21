import { useEffect, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { submitInquiry } from '../lib/api.ts';
import type { InquiryType, ServiceItem } from '../types.ts';
import { validateInquiryInput } from '../utils/portfolioLogic.ts';

interface InquiryModalProps {
  open: boolean;
  initialType: InquiryType;
  initialCategory?: string;
  services: ServiceItem[];
  onClose: () => void;
}

export function InquiryModal({
  open,
  initialType,
  initialCategory = '',
  services,
  onClose,
}: InquiryModalProps) {
  const [inquiryType, setInquiryType] = useState<InquiryType>(initialType);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [serviceCategory, setServiceCategory] = useState(initialCategory);
  const [projectDescription, setProjectDescription] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [desiredDeadline, setDesiredDeadline] = useState('');
  const [referenceLinks, setReferenceLinks] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setInquiryType(initialType);
      setServiceCategory(
        initialCategory ||
          (initialType === 'hire'
            ? 'Long-term / Part-time Technical Role'
            : initialType === 'component'
              ? 'Small Electronic Components'
              : services[0]?.title || 'Website Development'),
      );
      setFieldErrors({});
      setSubmitError('');
      setConfirmedRef(null);
    }
  }, [open, initialType, initialCategory, services]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const errors = validateInquiryInput({
      clientName,
      clientEmail,
      serviceCategory,
      projectDescription,
      referenceLinks,
    });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await submitInquiry({
        inquiryType,
        clientName,
        clientEmail,
        serviceCategory,
        projectDescription,
        budgetRange,
        desiredDeadline,
        referenceLinks,
      });
      if (res.confirmed && res.inquiry?.referenceCode) {
        setConfirmedRef(res.inquiry.referenceCode);
      } else {
        setSubmitError('The server did not confirm receipt. Please try again.');
      }
    } catch (err) {
      const typed = err as Error & { fields?: Record<string, string> };
      if (typed.fields) setFieldErrors(typed.fields);
      setSubmitError(typed.message || 'Unable to submit inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setClientName('');
    setClientEmail('');
    setProjectDescription('');
    setBudgetRange('');
    setDesiredDeadline('');
    setReferenceLinks('');
    setConfirmedRef(null);
    onClose();
  };

  const serviceOptions = Array.from(
    new Set([
      'Long-term / Part-time Technical Role',
      'Freelance Contract',
      ...services.map((s) => s.title),
      'Small Electronic Components',
      'Other Inquiry',
    ]),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
              {inquiryType === 'hire'
                ? 'Employment & Ongoing Roles'
                : inquiryType === 'component'
                  ? 'Electronic Components Request'
                  : 'Project Commission'}
            </p>
            <h2 id="inquiry-modal-title" className="font-display text-2xl font-medium tracking-tight">
              {inquiryType === 'hire' ? 'Hire Earl Jhon D. Dimla' : inquiryType === 'component' ? 'Request Components' : 'Commission a Project'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close inquiry dialog"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedRef ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display text-xl font-medium">Inquiry saved</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
              Your inquiry has been recorded securely. Keep this reference code for follow-up.
            </p>
            <p className="font-mono-num text-sm font-medium text-zinc-900 dark:text-[#F0EFEA] py-2 px-4 rounded-md bg-zinc-100 dark:bg-zinc-900 inline-block">
              {confirmedRef}
            </p>
            <div className="pt-4">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-6 py-2.5 rounded-md text-sm font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Your Name *
                </label>
                <input
                  id="inq-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
                {fieldErrors.clientName && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.clientName}</p>
                )}
              </div>

              <div>
                <label htmlFor="inq-email" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Email Address *
                </label>
                <input
                  id="inq-email"
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
                {fieldErrors.clientEmail && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.clientEmail}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="inq-service" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Service Category *
              </label>
              <select
                id="inq-service"
                value={serviceCategory}
                onChange={(e) => setServiceCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                {serviceOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.serviceCategory && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.serviceCategory}</p>
              )}
            </div>

            <div>
              <label htmlFor="inq-desc" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Project / Role Description *
              </label>
              <textarea
                id="inq-desc"
                rows={4}
                required
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="Share scope, deliverables, component quantities, or role expectations..."
                className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-y"
              />
              {fieldErrors.projectDescription && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.projectDescription}</p>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inq-budget" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Budget Range (optional)
                </label>
                <input
                  id="inq-budget"
                  type="text"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  placeholder="e.g., ₱5,000–₱15,000 or Negotiable"
                  className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>

              <div>
                <label htmlFor="inq-deadline" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Desired Deadline (optional)
                </label>
                <input
                  id="inq-deadline"
                  type="date"
                  value={desiredDeadline}
                  onChange={(e) => setDesiredDeadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>
            </div>

            <div>
              <label htmlFor="inq-links" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Reference Links (optional)
              </label>
              <input
                id="inq-links"
                type="text"
                value={referenceLinks}
                onChange={(e) => setReferenceLinks(e.target.value)}
                placeholder="https://example.com/brief"
                className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
              {fieldErrors.referenceLinks && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{fieldErrors.referenceLinks}</p>
              )}
            </div>

            {submitError && (
              <div className="p-3 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
                {submitError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2 text-sm font-medium rounded-md text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-medium rounded-md bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#F0EFEA] dark:text-[#111215] dark:hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Send Inquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
