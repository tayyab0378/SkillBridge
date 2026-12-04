
import { useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Mail, MapPin, ChevronDown, Send } from 'lucide-react';
import { submitContactMessage } from '@/lib/api';
import { useToast } from '@/components/Toast';
import Alert from '@/components/Alert';
import Spinner from '@/components/Spinner';

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const FAQS = [
  { q: 'Is SkillBridge really free?', a: 'Yes. Students exchange skills directly with each other - no fees, no credits, no payments. You teach what you know and learn what you do not.' },
  { q: 'Who can join?', a: 'Any university student. Register with your student email, fill in your profile, list the skills you can teach and the ones you want to learn.' },
  { q: 'Are sessions online or in person?', a: 'Both. When requesting a session you choose online (with a meeting link) or in person (with a public meeting spot on or near campus).' },
  { q: 'How do reviews work?', a: 'After a confirmed session is marked complete, both students can leave a star rating and a short review. Reviews appear on your public profile.' },
  { q: 'Is my contact information private?', a: 'Yes. You only chat inside SkillBridge, and in-person locations should always be public places - never share private home addresses.' },
];

export default function Contact() {
  const toast = useToast();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<ContactForm>();

  const onSubmit: SubmitHandler<ContactForm> = async (data) => {
    try {
      await submitContactMessage({
        name: data.name.trim(),
        email: data.email.trim(),
        subject: data.subject.trim(),
        message: data.message.trim(),
      });
      setSent(true);
      reset();
      toast('success', 'Your message has been sent. We usually reply within 2 working days.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not send your message. Please try again.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <section className="text-center">
        <span className="badge mx-auto bg-sage-light text-forest">Contact us</span>
        <h1 className="mt-4 text-3xl font-semibold text-charcoal sm:text-4xl">We are here to help</h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-charcoal-soft">
          Questions about your account, a session, or the platform? Check the common questions first, or send us a message.
        </p>
      </section>

      <div className="mt-12 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-charcoal">Send a message</h2>
            {sent && <div className="mt-4"><Alert kind="success">Thanks for reaching out! Your message is on its way to our team.</Alert></div>}
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="label">Your name</label>
                  <input id="name" className="input-field" placeholder="Amara Okafor" {...register('name', { required: 'Please tell us your name.' })} />
                  {errors.name && <p className="mt-1.5 text-xs font-medium text-error">{errors.name.message}</p>}
                </div>
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input id="email" type="email" className="input-field" placeholder="you@uni.edu" {...register('email', {
                    required: 'We need your email to reply.',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Please enter a valid email address.' },
                  })} />
                  {errors.email && <p className="mt-1.5 text-xs font-medium text-error">{errors.email.message}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="subject" className="label">Subject</label>
                <input id="subject" className="input-field" placeholder="Question about sessions" {...register('subject', { required: 'Please add a short subject.' })} />
                {errors.subject && <p className="mt-1.5 text-xs font-medium text-error">{errors.subject.message}</p>}
              </div>
              <div>
                <label htmlFor="message" className="label">Message</label>
                <textarea id="message" rows={5} className="input-field resize-none" placeholder="How can we help?" {...register('message', { required: 'Please write your message.', minLength: { value: 20, message: 'Please write at least 20 characters so we can help properly.' } })} />
                {errors.message && <p className="mt-1.5 text-xs font-medium text-error">{errors.message.message}</p>}
              </div>
              <button type="submit" className="btn-primary justify-self-start" disabled={isSubmitting}>
                {isSubmitting ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : <><Send className="h-4 w-4" /> Send message</>}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="card p-6 sm:p-8">
            <h2 className="text-xl font-semibold text-charcoal">Reach us directly</h2>
            <div className="mt-4 space-y-3">
              <p className="flex items-center gap-3 text-sm text-charcoal-soft"><Mail className="h-4 w-4 shrink-0 text-forest" /> hello@skillbridge.app</p>
              <p className="flex items-center gap-3 text-sm text-charcoal-soft"><MapPin className="h-4 w-4 shrink-0 text-forest" /> Student Hub, Room 204, Central Campus</p>
            </div>
            <h3 className="mt-8 flex items-center gap-2 text-base font-semibold text-charcoal"><ChevronDown className="h-4 w-4 text-forest" /> Common questions</h3>
            <div className="mt-3 divide-y divide-line">
              {FAQS.map((f, i) => (
                <div key={f.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-charcoal"
                    aria-expanded={openFaq === i}
                  >
                    {f.q}
                    <ChevronDown className={"h-4 w-4 shrink-0 text-charcoal-muted transition-transform duration-200 " + (openFaq === i ? 'rotate-180' : '')} />
                  </button>
                  {openFaq === i && <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">{f.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
