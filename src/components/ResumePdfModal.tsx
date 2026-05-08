import React from 'react';
import Modal from './ui/Modal';

interface ResumePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string;
  fileName?: string;
}

const ResumePdfModal: React.FC<ResumePdfModalProps> = ({ isOpen, onClose, pdfUrl, fileName }) => {
  if (!isOpen) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={fileName || 'Resume'} size="xl">
      <div className="w-full h-[80vh] flex flex-col bg-white">
        <iframe
          src={pdfUrl}
          title={fileName || 'Resume'}
          className="w-full h-full border rounded bg-white"
          style={{ background: 'white' }}
        />
      </div>
    </Modal>
  );
};

export default ResumePdfModal;
