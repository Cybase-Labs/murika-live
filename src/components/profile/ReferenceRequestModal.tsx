'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';

export type CreativeReference = {
  name: string;
  organisation: string;
  relationship: string;
  reference: string;
};

type Props = {
  displayName: string;
  preview?: boolean;
  onClose: () => void;
  onSubmit?: (reference: CreativeReference) => Promise<void>;
};

export default function ReferenceRequestModal({ displayName, preview = false, onClose, onSubmit }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [relationship, setRelationship] = useState('Client');
  const [reference, setReference] = useState('');
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !reference.trim()) {
      setNotice('Please enter your name and reference.');
      return;
    }
    if (preview || !onSubmit) {
      setNotice(preview ? 'Preview only — your reference has not been submitted.' : 'Reference submission is not available yet. Your reference has not been submitted.');
      return;
    }
    if (sending) return;
    setSending(true);
    setNotice('');
    try {
      await onSubmit({ name: name.trim(), organisation: organisation.trim(), relationship, reference: reference.trim() });
      onClose();
    } catch {
      setNotice('Unable to submit your reference. Please try again.');
    } finally {
      setSending(false);
    }
  }

  const fieldClass = 'mt-2 w-full rounded-[14px] border border-[#cdd3df] bg-white px-4 py-3 text-[#16181d] outline-none focus:border-[#873bff] focus:ring-2 focus:ring-purple-100';
  return (
    <dialog ref={dialog} aria-labelledby="reference-title" onCancel={onClose}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-[625px] overflow-y-auto rounded-[24px] border-0 bg-white p-7 text-[#16181d] shadow-2xl backdrop:bg-black/45 sm:p-8">
      <form onSubmit={submit}>
        <h2 id="reference-title" className="!text-2xl !font-bold !normal-case !tracking-normal">Leave a reference for {displayName}</h2>
        <p className="mt-2 text-sm text-[#475b7b]">Your reference is published once {displayName} approves it.</p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold text-[#344563]">Your name
            <input autoFocus required maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)} className={`${fieldClass} h-14 font-normal`} />
          </label>
          <label className="text-sm font-bold text-[#344563]">Role / organisation
            <input maxLength={200} value={organisation} onChange={event => setOrganisation(event.target.value)} className={`${fieldClass} h-14 font-normal`} />
          </label>
        </div>
        <label className="mt-5 block text-sm font-bold text-[#344563]">How did you work together?
          <select value={relationship} onChange={event => setRelationship(event.target.value)} className={`${fieldClass} h-14 font-normal`}>
            <option>Client</option><option>Collaborator</option><option>Colleague</option><option>Employer</option><option>Other</option>
          </select>
        </label>
        <label className="mt-5 block text-sm font-bold text-[#344563]">Your reference
          <textarea required maxLength={5000} rows={4} value={reference} onChange={event => setReference(event.target.value)} className={`${fieldClass} min-h-32 font-normal`} />
        </label>
        {notice && <p role="status" className="mt-3 text-sm text-[#475b7b]">{notice}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" disabled={sending} onClick={onClose} className="rounded-[14px] bg-[#f5f6f8] px-4 py-3 text-sm font-bold text-[#233653]">Cancel</button>
          <button type="submit" disabled={sending} className="rounded-[14px] bg-gradient-to-r from-[#ff1050] to-[#ff3266] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-pink-100 disabled:opacity-60">{sending ? 'Submitting...' : 'Submit reference'}</button>
        </div>
      </form>
    </dialog>
  );
}
