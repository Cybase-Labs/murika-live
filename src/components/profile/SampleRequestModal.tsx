'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { sendContextualProfileMessage } from '@/services/profile';

type Props = {
  requestKind?: 'samples' | 'quote';
  displayName: string;
  profileId?: string;
  preview: boolean;
  isLoggedIn: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
};

export default function SampleRequestModal({ requestKind = 'samples', displayName, profileId, preview, isLoggedIn, onClose, onRequireAuth }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !message.trim()) {
      setError('Please enter your name and a message.');
      return;
    }
    if (preview) {
      toast('Layout preview only — no message will be sent.');
      return;
    }
    if (!isLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!profileId || sending) return;
    setSending(true);
    setError('');
    try {
      await sendContextualProfileMessage(profileId, {
        subject: `${requestKind === 'quote' ? 'Quote request' : 'Work samples request'} from ${name.trim()}`,
        message: `${name.trim()}\n\n${message.trim()}`,
        context_type: requestKind === 'quote' ? 'SERVICE' : 'PORTFOLIO',
      });
      toast.success('Message sent');
      onClose();
    } catch {
      setError('Unable to send your message. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="sample-request-title" onCancel={onClose}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-[625px] overflow-y-auto rounded-[24px] border-0 bg-white p-7 text-[#16181d] shadow-2xl backdrop:bg-black/45 sm:p-8">
      <form onSubmit={submit}>
        <h2 id="sample-request-title" className="!text-2xl !font-bold !normal-case !tracking-normal">Message {displayName}</h2>
        <p className="mt-2 text-sm text-[#475b7b]">Available for bookings — message to collaborate</p>
        <label htmlFor="sample-sender-name" className="mt-5 block text-sm font-bold text-[#344563]">Your name</label>
        <input id="sample-sender-name" autoFocus required maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)}
          className="mt-2 h-14 w-full rounded-[14px] border border-[#cdd3df] px-4 outline-none focus:border-[#873bff] focus:ring-2 focus:ring-purple-100" />
        <label htmlFor="sample-request-message" className="mt-5 block text-sm font-bold text-[#344563]">What would you like to work on?</label>
        <textarea id="sample-request-message" required maxLength={5000} rows={4} placeholder="Project, timeline, budget..." value={message} onChange={event => setMessage(event.target.value)}
          className="mt-2 min-h-32 w-full rounded-[14px] border border-[#cdd3df] p-4 outline-none focus:border-[#873bff] focus:ring-2 focus:ring-purple-100" />
        {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={sending} className="rounded-[14px] bg-[#f5f6f8] px-4 py-3 text-sm font-bold text-[#233653]">Cancel</button>
          <button type="submit" disabled={sending} className="rounded-[14px] bg-gradient-to-r from-[#ff1050] to-[#ff3266] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-pink-100 disabled:opacity-60">{sending ? 'Sending...' : 'Send message'}</button>
        </div>
      </form>
    </dialog>
  );
}
