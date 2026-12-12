import { useState } from 'react';
import { Mail, Send, MapPin, Clock, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import SectionHeader from '../components/common/SectionHeader';
import Button from '../components/common/Button';
import SocialLinks from '../components/common/SocialLinks';
import { profileData } from '../data/profile';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    website: '', // honeypot field
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: null, message: '', showMailtoFallback: false });

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const buildMailtoHref = () => {
    const subjectText = form.subject.trim() || `Portfolio Inquiry from ${form.name.trim() || 'Visitor'}`;
    const bodyText = [
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      '',
      form.message.trim(),
    ].join('\n');
    return `mailto:${profileData.email}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: null, message: '', showMailtoFallback: false });

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedSubject = form.subject.trim();
    const trimmedMessage = form.message.trim();

    if (trimmedName.length < 2 || !trimmedEmail.includes('@') || trimmedSubject.length < 2 || trimmedMessage.length < 10) {
      setStatus({
        type: 'error',
        message: 'Please fill in your name, a valid email, a subject, and a message (at least 10 characters).',
        showMailtoFallback: false,
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/contact`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          message: trimmedMessage,
          website: form.website,
        }),
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const detail =
          payload?.detail ||
          (response.status === 422
            ? 'Please check your input fields (message must be at least 10 characters).'
            : 'Unable to reach the email backend service right now.');
        setStatus({
          type: 'error',
          message: detail,
          showMailtoFallback: true,
        });
        return;
      }

      setStatus({
        type: 'success',
        message: payload?.detail || 'Your message was sent successfully.',
        showMailtoFallback: false,
      });
      setForm({ name: '', email: '', subject: '', message: '', website: '' });
    } catch {
      setStatus({
        type: 'error',
        message: 'Email backend is currently offline or unreachable. Ensure the FastAPI server is running.',
        showMailtoFallback: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <SectionHeader
        badge="GET IN TOUCH"
        title="Contact &amp; Collaboration"
        subtitle="Open to architectural consulting, technical leadership roles, and ambitious engineering projects."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-base font-bold text-text-primary-dark mb-1">Direct Channels</h3>
            <p className="text-xs text-text-secondary-dark">Reach out directly via email or professional networks.</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 text-sm text-text-secondary-dark">
              <div className="p-2.5 rounded-pill bg-white dark:bg-white/10 shadow-sm text-mint-600 dark:text-mint-400 border border-black/5 dark:border-white/10">
                <Mail size={18} />
              </div>
              <div>
                <p className="text-xs text-text-muted-dark">Email Address</p>
                <a href={`mailto:${profileData.email}`} className="font-semibold text-text-primary-dark hover:text-mint-600 dark:hover:text-mint-400">
                  {profileData.email}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-text-secondary-dark">
              <div className="p-2.5 rounded-pill bg-white dark:bg-white/10 shadow-sm text-mint-600 dark:text-mint-400 border border-black/5 dark:border-white/10">
                <MapPin size={18} />
              </div>
              <div>
                <p className="text-xs text-text-muted-dark">Current Base</p>
                <p className="font-semibold text-text-primary-dark">{profileData.location}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-text-secondary-dark">
              <div className="p-2.5 rounded-pill bg-white dark:bg-white/10 shadow-sm text-mint-600 dark:text-mint-400 border border-black/5 dark:border-white/10">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-xs text-text-muted-dark">Average Response Time</p>
                <p className="font-semibold text-text-primary-dark">{profileData.responseCadence}</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-black/5 dark:border-white/10">
            <p className="text-xs text-text-muted-dark mb-2">Connect online</p>
            <SocialLinks />
          </div>
        </div>

        <div className="lg:col-span-2 glass-card p-6 md:p-8">
          <h3 className="text-base font-bold text-text-primary-dark mb-4">Send a Message</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Hidden honeypot input for anti-spam */}
            <input
              type="text"
              name="website"
              value={form.website}
              onChange={handleChange('website')}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className="text-xs font-semibold text-text-secondary-dark">Your Name</label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.name}
                  onChange={handleChange('name')}
                  placeholder="e.g. Alex Rivera"
                  className="w-full px-3.5 py-2.5 rounded-inner bg-white/70 dark:bg-white/10 border border-white dark:border-white/10 text-sm text-text-primary-dark dark:placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-mint-300"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="contact-email" className="text-xs font-semibold text-text-secondary-dark">Email Address</label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={120}
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="alex@company.com"
                  className="w-full px-3.5 py-2.5 rounded-inner bg-white/70 dark:bg-white/10 border border-white dark:border-white/10 text-sm text-text-primary-dark dark:placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-mint-300"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-subject" className="text-xs font-semibold text-text-secondary-dark">Subject / Inquiry</label>
              <input
                id="contact-subject"
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={form.subject}
                onChange={handleChange('subject')}
                placeholder="Architectural Advisory / Role Opportunity"
                className="w-full px-3.5 py-2.5 rounded-inner bg-white/70 dark:bg-white/10 border border-white dark:border-white/10 text-sm text-text-primary-dark dark:placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-mint-300"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="text-xs font-semibold text-text-secondary-dark">Message Details</label>
              <textarea
                id="contact-message"
                rows={4}
                required
                minLength={10}
                maxLength={3000}
                value={form.message}
                onChange={handleChange('message')}
                placeholder="Briefly describe your team, project scope, or opportunity..."
                className="w-full px-3.5 py-2.5 rounded-inner bg-white/70 dark:bg-white/10 border border-white dark:border-white/10 text-sm text-text-primary-dark dark:placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-mint-300 resize-none"
              />
            </div>

            {status.type === 'success' && (
              <div className="p-3.5 rounded-inner bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-700 dark:text-mint-300">
                <CheckCircle2 size={16} className="shrink-0" />
                <span>{status.message}</span>
              </div>
            )}

            {status.type === 'error' && (
              <div className="p-3.5 rounded-inner bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-500" />
                  <span>{status.message}</span>
                </div>
                {status.showMailtoFallback && (
                  <a
                    href={buildMailtoHref()}
                    className="inline-flex items-center gap-1 font-semibold underline hover:opacity-80 shrink-0"
                  >
                    <span>Send via Email App</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}

            <Button variant="primary" icon={Send} type="submit" disabled={submitting} className="cursor-pointer disabled:opacity-60">
              {submitting ? 'Sending...' : 'Transmit Message'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
