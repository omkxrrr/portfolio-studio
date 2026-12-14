import { useState, useRef } from 'react';
import { SwapArrowCircle } from './Icons';

export function ContactSection({ profile }) {
  const formRef = useRef(null);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    service: 'Java / Spring Boot + React Full-Stack',
    budget: '₹15,000 – ₹45,000 (INR)',
    message: '',
  });
  const [touchedErrors, setTouchedErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);

  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState(null);

  function validateField(el) {
    if (!el || !el.name) return;
    const isValid = el.validity.valid;
    setTouchedErrors((prev) => ({
      ...prev,
      [el.name]: !isValid,
    }));
    el.classList.toggle('user-invalid-fallback', !isValid);
    el.setAttribute('aria-invalid', isValid ? 'false' : 'true');
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
    if (touchedErrors[name]) {
      validateField(e.target);
    }
  }

  function handleBlur(e) {
    if (e.target.value.trim() !== '' || touchedErrors[e.target.name]) {
      validateField(e.target);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;

    const controls = Array.from(form.querySelectorAll('input, select, textarea'));
    let firstInvalid = null;

    controls.forEach((el) => {
      validateField(el);
      if (!el.validity.valid && !firstInvalid) {
        firstInvalid = el;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      setStatus({
        type: 'error',
        text: 'Please fix the highlighted fields before sending your inquiry.',
      });
      return;
    }

    setSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState),
      });

      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || 'Could not submit inquiry.');
      }

      const waText = encodeURIComponent(
        `Hi Omkar! I submitted inquiry ${payload.id} on your portfolio.\nName: ${formState.name}\nEmail: ${formState.email}\nService: ${formState.service}\nBudget: ${formState.budget}\nBrief: ${formState.message}`
      );
      setSubmittedWhatsAppUrl(`https://wa.me/919168505043?text=${waText}`);

      setStatus({
        type: 'success',
        text: payload.emailSent
          ? `Inquiry received & emailed to Omkar (Ref #${payload.id}). He will reply to ${formState.email} within 24 hours.`
          : `Inquiry saved (Ref #${payload.id}). Omkar can view it in his Studio dashboard — or click below to ping him directly on WhatsApp!`,
      });
      form.reset();
      setFormState({
        name: '',
        email: '',
        service: 'Java / Spring Boot + React Full-Stack',
        budget: '₹15,000 – ₹45,000 (INR)',
        message: '',
      });
      setTouchedErrors({});
      controls.forEach((el) => {
        el.classList.remove('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'false');
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text:
          err.message === 'Failed to fetch'
            ? `Java backend server is offline right now. Email directly at ${profile.email} or call ${profile.phone}.`
            : err.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact-section" className="section-block" aria-labelledby="contact-heading">
      <div className="contact-grid">
        <div>
          <span className="mono-label">Let&apos;s Work Together</span>
          <h2 id="contact-heading" className="section-title">
            Have a project or role in mind?
          </h2>
          <p style={{ color: 'var(--ink-secondary)', marginTop: '1rem', maxWidth: '46ch' }}>
            Whether you need a Java + Spring Boot backend, a Razorpay e-commerce store, WhatsApp
            automation, or creative reels &amp; performance ads — send a quick note below.
          </p>

          <div
            style={{
              marginTop: '1.75rem',
              padding: '1.45rem',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              display: 'grid',
              gap: '0.7rem',
            }}
          >
            <div className="availability-pill">
              <span className="status-dot ah-ping" aria-hidden="true" />
              {profile.availability} · {profile.location}
            </div>
            <a href={`mailto:${profile.email}`} className="wipe-link contact-info-link" style={{ fontWeight: 700, fontSize: '1.08rem', width: 'fit-content' }}>
              {profile.email}
            </a>
            <a href={profile.whatsappUrl} target="_blank" rel="noreferrer" className="wipe-link contact-info-link" style={{ fontWeight: 600, fontSize: '1rem', width: 'fit-content', color: 'var(--accent)' }}>
              WhatsApp / Call: {profile.phone}
            </a>
            <span style={{ color: 'var(--ink-secondary)', fontSize: '0.86rem' }}>
              On-time delivery · Clear communication · Bulk reel packages available
            </span>
          </div>
        </div>

        <form
          ref={formRef}
          className="contact-form-card"
          onSubmit={handleSubmit}
          noValidate
          aria-labelledby="contact-heading"
        >
          <div className="field">
            <label htmlFor="contact-name">
              Your name <span aria-hidden="true">*</span>
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              value={formState.name}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={touchedErrors.name ? 'true' : 'false'}
              aria-describedby={touchedErrors.name ? 'name-error' : undefined}
              placeholder="e.g. Rohan Sharma"
            />
            <span id="name-error" className="error-msg">
              Please enter your full name (at least 2 characters).
            </span>
          </div>

          <div className="field">
            <label htmlFor="contact-email">
              Email address <span aria-hidden="true">*</span>
            </label>
            <span id="email-hint" className="hint">
              Format: you@company.com
            </span>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck="false"
              required
              value={formState.email}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={touchedErrors.email ? 'true' : 'false'}
              aria-describedby={touchedErrors.email ? 'email-hint email-error' : 'email-hint'}
              placeholder="you@company.com"
            />
            <span id="email-error" className="error-msg">
              Enter a valid email address in the format you@example.com.
            </span>
          </div>

          <div className="field">
            <label htmlFor="contact-service">What do you need?</label>
            <select
              id="contact-service"
              name="service"
              value={formState.service}
              onChange={handleChange}
            >
              <option value="Java / Spring Boot + React Full-Stack">Java / Spring Boot + React Full-Stack</option>
              <option value="E-Commerce & Razorpay Storefront">E-Commerce &amp; Razorpay Storefront</option>
              <option value="WhatsApp Order Automation">WhatsApp Order Automation</option>
              <option value="Reel Shoot & Video Editing (₹1,200–₹1,500)">Reel Shoot &amp; Video Editing (₹1,200–₹1,500+)</option>
              <option value="Google / Meta Performance Ads & Website Handling">Google / Meta Ads &amp; Website Handling</option>
              <option value="Full-Time Software Developer Opportunity">Full-Time Software Developer Opportunity</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="contact-budget">Estimated budget / package</label>
            <select
              id="contact-budget"
              name="budget"
              value={formState.budget}
              onChange={handleChange}
            >
              <option value="₹1,200 – ₹1,500 (2 Video Edit + Shoot)">₹1,200 – ₹1,500 (2 Video Edit + Shoot)</option>
              <option value="₹5,000 – ₹15,000 (Bulk Reels / Website Handling)">₹5,000 – ₹15,000 (Bulk Reels / Website Handling)</option>
              <option value="₹15,000 – ₹45,000 (INR)">₹15,000 – ₹45,000 (Full Website / Backend)</option>
              <option value="₹45,000+ (INR Full-Stack Build)">₹45,000+ (Full-Stack E-Commerce / Custom Build)</option>
              <option value="Full-Time Compensation">Full-Time Role Discussion</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="contact-message">
              Project / role details <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              minLength={15}
              value={formState.message}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={touchedErrors.message ? 'true' : 'false'}
              aria-describedby={touchedErrors.message ? 'message-error' : undefined}
              placeholder="Tell me about your website, Java API, reel shoot, or developer role..."
            />
            <span id="message-error" className="error-msg">
              Please write a short brief (at least 15 characters).
            </span>
          </div>

          <button
            type="submit"
            className="pill-btn pill-btn--primary"
            disabled={submitting}
            style={{ width: '100%', justifyContent: 'space-between' }}
          >
            <span>{submitting ? 'Sending to Java Studio API...' : 'Send inquiry'}</span>
            <SwapArrowCircle variant="right" />
          </button>

          <div role="status" aria-live="polite">
            {status && (
              <div
                className={`form-status ${
                  status.type === 'success' ? 'is-success' : 'is-error'
                }`}
              >
                <div>{status.text}</div>
                {status.type === 'success' && submittedWhatsAppUrl && (
                  <div style={{ marginTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <a
                      href={submittedWhatsAppUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pill-btn pill-btn--dark"
                      style={{ minHeight: '40px', fontSize: '0.86rem' }}
                    >
                      <span>Ping on WhatsApp (+91 9168505043)</span>
                      <SwapArrowCircle variant="up-right" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
