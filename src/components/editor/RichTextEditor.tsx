'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImageIcon, Link2, Unlink } from 'lucide-react';
import { uploadFile, FileType } from '@/services/profile';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClassName?: string;
  editorClassName?: string;
  uploadingLabel?: string;
  tipText?: string;
  onBlur?: () => void;
  onError?: (message: string) => void;
  showPreview?: boolean;
  previewTitle?: string;
  previewEmptyText?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write here...',
  minHeightClassName = 'min-h-[320px]',
  editorClassName = '',
  uploadingLabel = 'Uploading...',
  tipText,
  onBlur,
  onError,
  showPreview = false,
  previewTitle = 'Live Preview',
  previewEmptyText = 'Formatted content preview appears here while you write.',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textColorInputRef = useRef<HTMLInputElement>(null);
  const highlightColorInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const hasMeaningfulRichText = (html: string): boolean => {
    const plainText = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    const hasImage = /<img[\s>]/i.test(html);
    return Boolean(plainText || hasImage);
  };

  const sanitizeHtml = (html: string): string => {
    if (!html) return '';

    if (typeof window === 'undefined') {
      return html
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
        .replace(/\son\w+="[^"]*"/gi, '')
        .replace(/\son\w+='[^']*'/gi, '')
        .replace(/(href|src)\s*=\s*(['"])\s*javascript:[\s\S]*?\2/gi, '$1="#"');
    }

    const container = document.createElement('div');
    container.innerHTML = html;

    container.querySelectorAll('script, style, iframe, object, embed, link, meta').forEach((el) => el.remove());

    container.querySelectorAll('*').forEach((el) => {
      const attrs = Array.from(el.attributes);
      attrs.forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();

        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
          return;
        }

        if ((name === 'href' || name === 'src') && value.startsWith('javascript:')) {
          el.removeAttribute(attr.name);
          return;
        }
      });
    });

    return container.innerHTML;
  };

  const syncEditorHtml = () => {
    const html = editorRef.current?.innerHTML || '';
    onChange(sanitizeHtml(html));
  };

  const saveEditorSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return;
    const range = selection.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreEditorSelection = () => {
    const selection = window.getSelection();
    if (!selection || !savedRangeRef.current) return;
    try {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    } catch {
      // Ignore stale ranges.
    }
  };

  const applyFormatting = (format: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    restoreEditorSelection();

    switch (format) {
      case 'bold':
        document.execCommand('bold');
        break;
      case 'italic':
        document.execCommand('italic');
        break;
      case 'heading1':
        document.execCommand('formatBlock', false, 'H1');
        break;
      case 'heading2':
        document.execCommand('formatBlock', false, 'H2');
        break;
      case 'heading3':
        document.execCommand('formatBlock', false, 'H3');
        break;
      case 'blockquote':
        document.execCommand('formatBlock', false, '<blockquote>');
        break;
      case 'list':
        document.execCommand('insertUnorderedList');
        break;
      case 'orderedList':
        document.execCommand('insertOrderedList');
        break;
      case 'link': {
        const url = window.prompt('Enter link URL (https://...)');
        if (url) document.execCommand('createLink', false, url);
        break;
      }
      case 'unlink':
        document.execCommand('unlink');
        break;
      default:
        return;
    }

    saveEditorSelection();
    syncEditorHtml();
  };

  const applyCommand = (command: string, commandValue?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    restoreEditorSelection();
    document.execCommand(command, false, commandValue);
    saveEditorSelection();
    syncEditorHtml();
  };

  const applyBlockFormat = (tag: 'p' | 'h1' | 'h2' | 'h3' | 'pre' | 'blockquote') => {
    applyCommand('formatBlock', tag.toUpperCase());
  };

  const applyList = (ordered: boolean) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    restoreEditorSelection();
    document.execCommand(ordered ? 'insertOrderedList' : 'insertUnorderedList');
    saveEditorSelection();
    syncEditorHtml();
  };

  const handleEditorImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];
    setIsUploadingImage(true);

    try {
      const res = await uploadFile(file, FileType.PORTFOLIO_IMAGE, 'Editor inline image');
      const id = res.id || (res as any).data?.id;
      if (!id) throw new Error('Failed to get image ID');

      if (editorRef.current) {
        editorRef.current.focus();
        restoreEditorSelection();
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) {
          editorRef.current.innerHTML += `<p><img src="/api/files/stream/id/${id}" alt="${file.name}" class="max-w-full h-auto rounded-lg my-4" /></p>`;
        } else {
          const range = selection.getRangeAt(0);
          const img = document.createElement('img');
          img.src = `/api/files/stream/id/${id}`;
          img.alt = file.name;
          img.className = 'max-w-full h-auto rounded-lg my-4';
          range.deleteContents();
          range.insertNode(img);

          const spacer = document.createElement('p');
          spacer.appendChild(document.createElement('br'));
          img.parentNode?.insertBefore(spacer, img.nextSibling);

          const newRange = document.createRange();
          newRange.setStart(spacer, 0);
          newRange.collapse(true);
          selection.removeAllRanges();
          selection.addRange(newRange);
          savedRangeRef.current = newRange.cloneRange();
        }
      }

      syncEditorHtml();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to upload image to editor.';
      onError?.(msg);
    } finally {
      setIsUploadingImage(false);
      if (e.target) e.target.value = '';
    }
  };

  useEffect(() => {
    if (!editorRef.current) return;
    const safeValue = sanitizeHtml(value);
    if (editorRef.current.innerHTML !== safeValue) {
      editorRef.current.innerHTML = safeValue;
    }
  }, [value]);

  const sanitizedPreviewValue = useMemo(() => sanitizeHtml(value), [value]);

  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('defaultParagraphSeparator', false, 'p');
    editorRef.current.blur();
  }, []);

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-3 p-2 bg-gray-50 rounded-lg border border-gray-200 flex-wrap">
        <button type="button" onClick={() => applyFormatting('bold')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Bold"><span className="text-sm font-bold text-gray-700">B</span></button>
        <button type="button" onClick={() => applyFormatting('italic')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Italic"><span className="text-sm italic text-gray-700">I</span></button>
        <button type="button" onClick={() => applyCommand('underline')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Underline"><span className="text-sm underline text-gray-700">U</span></button>
        <button type="button" onClick={() => applyCommand('strikeThrough')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Strikethrough"><span className="text-xs line-through text-gray-700">S</span></button>
        <button type="button" onClick={() => applyCommand('subscript')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Subscript"><span className="text-xs text-gray-700">X₂</span></button>
        <button type="button" onClick={() => applyCommand('superscript')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Superscript"><span className="text-xs text-gray-700">X²</span></button>
        <button type="button" onClick={() => applyBlockFormat('h1')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="H1"><span className="text-xs font-bold text-gray-700">H1</span></button>
        <button type="button" onClick={() => applyBlockFormat('h2')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="H2"><span className="text-xs font-bold text-gray-700">H2</span></button>
        <button type="button" onClick={() => applyBlockFormat('h3')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="H3"><span className="text-xs font-bold text-gray-700">H3</span></button>
        <button type="button" onClick={() => applyBlockFormat('p')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Paragraph"><span className="text-xs text-gray-700">P</span></button>
        <button type="button" onClick={() => applyBlockFormat('pre')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Code block"><span className="text-[10px] text-gray-700">{`</>`}</span></button>
        <button type="button" onClick={() => applyFormatting('blockquote')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Quote"><span className="text-sm text-gray-700">&quot;</span></button>
        <button type="button" onClick={() => applyFormatting('link')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Add link"><Link2 className="w-4 h-4 text-gray-700" /></button>
        <button type="button" onClick={() => applyFormatting('unlink')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Remove link"><Unlink className="w-4 h-4 text-gray-700" /></button>
        <button type="button" onClick={() => applyList(false)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="List"><span className="text-sm text-gray-700">•</span></button>
        <button type="button" onClick={() => applyList(true)} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Ordered list"><span className="text-xs text-gray-700">1.</span></button>
        <button type="button" onClick={() => applyCommand('indent')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Indent"><span className="text-xs text-gray-700">⇥</span></button>
        <button type="button" onClick={() => applyCommand('outdent')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Outdent"><span className="text-xs text-gray-700">⇤</span></button>
        <button type="button" onClick={() => applyCommand('justifyLeft')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Align left"><span className="text-xs text-gray-700">L</span></button>
        <button type="button" onClick={() => applyCommand('justifyCenter')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Align center"><span className="text-xs text-gray-700">C</span></button>
        <button type="button" onClick={() => applyCommand('justifyRight')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Align right"><span className="text-xs text-gray-700">R</span></button>
        <button type="button" onClick={() => applyCommand('justifyFull')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Justify"><span className="text-xs text-gray-700">J</span></button>
        <button type="button" onClick={() => applyCommand('insertHorizontalRule')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Horizontal line"><span className="text-xs text-gray-700">―</span></button>
        <button type="button" onClick={() => applyCommand('removeFormat')} className="px-2 h-8 inline-flex items-center hover:bg-gray-200 rounded transition-colors text-xs font-medium text-gray-700" title="Clear formatting">Clear</button>
        <button type="button" onClick={() => applyCommand('undo')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Undo"><span className="text-xs text-gray-700">↶</span></button>
        <button type="button" onClick={() => applyCommand('redo')} className="w-8 h-8 flex items-center justify-center hover:bg-gray-200 rounded transition-colors" title="Redo"><span className="text-xs text-gray-700">↷</span></button>
        <button type="button" onClick={() => { saveEditorSelection(); textColorInputRef.current?.click(); }} className="px-2 h-8 inline-flex items-center hover:bg-gray-200 rounded transition-colors text-xs font-medium text-gray-700" title="Text color">Color</button>
        <button type="button" onClick={() => { saveEditorSelection(); highlightColorInputRef.current?.click(); }} className="px-2 h-8 inline-flex items-center hover:bg-gray-200 rounded transition-colors text-xs font-medium text-gray-700" title="Highlight">Mark</button>
        <button type="button" onClick={() => imageInputRef.current?.click()} className="px-2 h-8 inline-flex items-center gap-1 hover:bg-gray-200 rounded transition-colors text-xs font-medium text-gray-700" title="Upload image">
          <ImageIcon className="w-4 h-4" />
          {isUploadingImage ? uploadingLabel : 'Image'}
        </button>
      </div>

      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleEditorImageUpload} />
      <input ref={textColorInputRef} type="color" className="hidden" onChange={(e) => applyCommand('foreColor', e.target.value)} />
      <input ref={highlightColorInputRef} type="color" className="hidden" onChange={(e) => applyCommand('hiliteColor', e.target.value)} />

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={syncEditorHtml}
        onKeyUp={saveEditorSelection}
        onMouseUp={saveEditorSelection}
        onBlur={() => {
          saveEditorSelection();
          onBlur?.();
        }}
        className={`w-full ${minHeightClassName} px-5 py-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#fff0f4] bg-white prose prose-sm max-w-none leading-relaxed [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:text-xl [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_p]:my-3 [&_p:empty]:h-6 [&_p>br:only-child]:hidden [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_img]:my-4 empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:pointer-events-none border-gray-300 ${editorClassName}`}
        style={{ fontFamily: "var(--font-body), 'Glancyr', sans-serif" }}
        data-placeholder={placeholder}
      />

      {tipText && !hasMeaningfulRichText(value) && (
        <p className="text-xs text-gray-500 mt-2">{tipText}</p>
      )}

      {showPreview && (
        <div className="mt-5 p-4 border border-gray-200 bg-gray-50 rounded-lg">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">{previewTitle}</p>
          {hasMeaningfulRichText(sanitizedPreviewValue) ? (
            <div
              className="prose prose-sm max-w-none text-gray-800 leading-relaxed [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:text-xl [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_p]:my-4 [&_p:empty]:h-6 [&_p>br:only-child]:hidden [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_img]:my-4"
              style={{ fontFamily: "var(--font-body), 'Glancyr', sans-serif" }}
              dangerouslySetInnerHTML={{ __html: sanitizedPreviewValue }}
            />
          ) : (
            <p className="text-sm text-gray-400 italic">{previewEmptyText}</p>
          )}
        </div>
      )}
    </div>
  );
}
